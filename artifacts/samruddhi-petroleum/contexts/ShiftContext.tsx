import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type ShiftMeta = {
  shiftId: string;
  dsmId: string;
  dateIn: string;
  timeIn: string;
  shiftNumber: 1 | 2 | 3;
  qrScannerNo: string;
  startedAt: number;
};

export type FuelType = "HSD" | "MS";
export type PointNo = 1 | 2 | 3 | 4;

export type NozzleEntry = {
  id: string;
  pointNo: PointNo;
  fuel: FuelType;
  opening: number | null;
  closing: number | null;
  rate: number | null;
  createdAt: number;
};

export type CreditEntry = {
  id: string;
  customer: string;
  amount: number | null;
  createdAt: number;
};

export type Collections = {
  cash: number | null;
  upi: number | null;
  card: number | null;
  creditEntries: CreditEntry[];
  notes: string;
};

export type ShiftDraft = {
  meta: ShiftMeta;
  nozzles: NozzleEntry[];
  collections: Collections;
};

export type ShiftStatus = "pending" | "approved" | "rejected";

export type ShiftSnapshot = ShiftDraft & {
  submittedAt: number;
  totalSales: number;
  totalCollections: number;
  difference: number;
  status: ShiftStatus;
  reviewedBy?: string;
  reviewedAt?: number;
  reviewNote?: string;
};

type ShiftContextValue = {
  draft: ShiftDraft | null;
  history: ShiftSnapshot[];
  hydrated: boolean;
  startShift: (
    input: Omit<ShiftMeta, "shiftId" | "startedAt">,
  ) => Promise<ShiftMeta>;
  endShift: () => Promise<void>;
  addNozzle: () => NozzleEntry | null;
  updateNozzle: (id: string, patch: Partial<NozzleEntry>) => void;
  removeNozzle: (id: string) => void;
  updateCollections: (patch: Partial<Collections>) => void;
  addCredit: () => CreditEntry | null;
  updateCredit: (id: string, patch: Partial<CreditEntry>) => void;
  removeCredit: (id: string) => void;
  submitShift: () => Promise<ShiftSnapshot | null>;
  reviewShift: (
    id: string,
    decision: "approved" | "rejected",
    reviewer: string,
    note?: string,
  ) => void;
  getShift: (id: string) => ShiftSnapshot | null;
};

const DRAFT_KEY = "samruddhi.shift.draft.v2";
const HISTORY_KEY = "samruddhi.shift.history.v1";

function genId(prefix: string): string {
  return (
    prefix +
    "-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).slice(2, 6).toUpperCase()
  );
}

function emptyCollections(): Collections {
  return {
    cash: null,
    upi: null,
    card: null,
    creditEntries: [],
    notes: "",
  };
}

const ShiftContext = createContext<ShiftContextValue | undefined>(undefined);

export function ShiftProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<ShiftDraft | null>(null);
  const [history, setHistory] = useState<ShiftSnapshot[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [rawDraft, rawHistory] = await Promise.all([
          AsyncStorage.getItem(DRAFT_KEY),
          AsyncStorage.getItem(HISTORY_KEY),
        ]);
        if (rawDraft) {
          const parsed = JSON.parse(rawDraft) as ShiftDraft;
          if (!parsed.collections) {
            parsed.collections = emptyCollections();
          }
          setDraft(parsed);
        }
        if (rawHistory) {
          const list = JSON.parse(rawHistory) as ShiftSnapshot[];
          setHistory(
            list.map((s) => ({ ...s, status: s.status ?? "pending" })),
          );
        }
      } catch {
        // ignore
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    if (draft) {
      AsyncStorage.setItem(DRAFT_KEY, JSON.stringify(draft)).catch(() => {});
    } else {
      AsyncStorage.removeItem(DRAFT_KEY).catch(() => {});
    }
  }, [draft, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(HISTORY_KEY, JSON.stringify(history)).catch(() => {});
  }, [history, hydrated]);

  const startShift = useCallback<ShiftContextValue["startShift"]>(
    async (input) => {
      const meta: ShiftMeta = {
        ...input,
        shiftId: genId("SHIFT"),
        startedAt: Date.now(),
      };
      setDraft({ meta, nozzles: [], collections: emptyCollections() });
      return meta;
    },
    [],
  );

  const endShift = useCallback(async () => {
    setDraft(null);
  }, []);

  const addNozzle = useCallback(() => {
    let created: NozzleEntry | null = null;
    setDraft((prev) => {
      if (!prev) return prev;
      const used = new Set(prev.nozzles.map((n) => n.pointNo));
      const nextPoint = ([1, 2, 3, 4] as PointNo[]).find((p) => !used.has(p));
      const fallbackPoint: PointNo = nextPoint ?? 1;
      const newEntry: NozzleEntry = {
        id: genId("NZ"),
        pointNo: fallbackPoint,
        fuel: fallbackPoint <= 2 ? "MS" : "HSD",
        opening: null,
        closing: null,
        rate: null,
        createdAt: Date.now(),
      };
      created = newEntry;
      return { ...prev, nozzles: [...prev.nozzles, newEntry] };
    });
    return created;
  }, []);

  const updateNozzle = useCallback<ShiftContextValue["updateNozzle"]>(
    (id, patch) => {
      setDraft((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          nozzles: prev.nozzles.map((n) =>
            n.id === id ? { ...n, ...patch } : n,
          ),
        };
      });
    },
    [],
  );

  const removeNozzle = useCallback<ShiftContextValue["removeNozzle"]>((id) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, nozzles: prev.nozzles.filter((n) => n.id !== id) };
    });
  }, []);

  const updateCollections = useCallback<
    ShiftContextValue["updateCollections"]
  >((patch) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, collections: { ...prev.collections, ...patch } };
    });
  }, []);

  const addCredit = useCallback(() => {
    let created: CreditEntry | null = null;
    setDraft((prev) => {
      if (!prev) return prev;
      const newEntry: CreditEntry = {
        id: genId("CR"),
        customer: "",
        amount: null,
        createdAt: Date.now(),
      };
      created = newEntry;
      return {
        ...prev,
        collections: {
          ...prev.collections,
          creditEntries: [...prev.collections.creditEntries, newEntry],
        },
      };
    });
    return created;
  }, []);

  const updateCredit = useCallback<ShiftContextValue["updateCredit"]>(
    (id, patch) => {
      setDraft((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          collections: {
            ...prev.collections,
            creditEntries: prev.collections.creditEntries.map((c) =>
              c.id === id ? { ...c, ...patch } : c,
            ),
          },
        };
      });
    },
    [],
  );

  const removeCredit = useCallback<ShiftContextValue["removeCredit"]>((id) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        collections: {
          ...prev.collections,
          creditEntries: prev.collections.creditEntries.filter(
            (c) => c.id !== id,
          ),
        },
      };
    });
  }, []);

  const submitShift = useCallback<ShiftContextValue["submitShift"]>(async () => {
    let snap: ShiftSnapshot | null = null;
    setDraft((prev) => {
      if (!prev) return prev;
      const totalSales = computeRunningSales(prev.nozzles);
      const totalCollections = computeTotalCollections(prev.collections);
      snap = {
        ...prev,
        submittedAt: Date.now(),
        totalSales,
        totalCollections,
        difference: totalSales - totalCollections,
        status: "pending",
      };
      return null;
    });
    if (snap) {
      setHistory((h) => [snap as ShiftSnapshot, ...h]);
    }
    return snap;
  }, []);

  const reviewShift = useCallback<ShiftContextValue["reviewShift"]>(
    (id, decision, reviewer, note) => {
      setHistory((h) =>
        h.map((s) =>
          s.meta.shiftId === id
            ? {
                ...s,
                status: decision,
                reviewedBy: reviewer,
                reviewedAt: Date.now(),
                reviewNote: note,
              }
            : s,
        ),
      );
    },
    [],
  );

  const getShift = useCallback<ShiftContextValue["getShift"]>(
    (id) => history.find((s) => s.meta.shiftId === id) ?? null,
    [history],
  );

  const value = useMemo<ShiftContextValue>(
    () => ({
      draft,
      history,
      hydrated,
      startShift,
      endShift,
      addNozzle,
      updateNozzle,
      removeNozzle,
      updateCollections,
      addCredit,
      updateCredit,
      removeCredit,
      submitShift,
      reviewShift,
      getShift,
    }),
    [
      draft,
      history,
      hydrated,
      startShift,
      endShift,
      addNozzle,
      updateNozzle,
      removeNozzle,
      updateCollections,
      addCredit,
      updateCredit,
      removeCredit,
      submitShift,
      reviewShift,
      getShift,
    ],
  );

  return (
    <ShiftContext.Provider value={value}>{children}</ShiftContext.Provider>
  );
}

export function useShift() {
  const ctx = useContext(ShiftContext);
  if (!ctx) throw new Error("useShift must be used inside <ShiftProvider>");
  return ctx;
}

export function computeNozzleTotals(entry: NozzleEntry) {
  const opening = entry.opening ?? 0;
  const closing = entry.closing ?? 0;
  const rate = entry.rate ?? 0;
  const qty = Math.max(0, closing - opening);
  const amount = qty * rate;
  return { qty, amount };
}

export function computeRunningSales(nozzles: NozzleEntry[]) {
  return nozzles.reduce((sum, n) => sum + computeNozzleTotals(n).amount, 0);
}

export function computeCreditTotal(entries: CreditEntry[]) {
  return entries.reduce((sum, e) => sum + (e.amount ?? 0), 0);
}

export function computeTotalCollections(c: Collections) {
  const cash = c.cash ?? 0;
  const upi = c.upi ?? 0;
  const card = c.card ?? 0;
  const credit = computeCreditTotal(c.creditEntries);
  return cash + upi + card + credit;
}
