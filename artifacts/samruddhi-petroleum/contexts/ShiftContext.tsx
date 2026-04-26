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

export type ShiftDraft = {
  meta: ShiftMeta;
  nozzles: NozzleEntry[];
};

type ShiftContextValue = {
  draft: ShiftDraft | null;
  hydrated: boolean;
  startShift: (
    input: Omit<ShiftMeta, "shiftId" | "startedAt">,
  ) => Promise<ShiftMeta>;
  endShift: () => Promise<void>;
  addNozzle: () => NozzleEntry | null;
  updateNozzle: (id: string, patch: Partial<NozzleEntry>) => void;
  removeNozzle: (id: string) => void;
};

const STORAGE_KEY = "samruddhi.shift.draft.v2";

function genId(prefix: string): string {
  return (
    prefix +
    "-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).slice(2, 6).toUpperCase()
  );
}

const ShiftContext = createContext<ShiftContextValue | undefined>(undefined);

export function ShiftProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<ShiftDraft | null>(null);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (raw) setDraft(JSON.parse(raw) as ShiftDraft);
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
      AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(draft)).catch(() => {});
    } else {
      AsyncStorage.removeItem(STORAGE_KEY).catch(() => {});
    }
  }, [draft, hydrated]);

  const startShift = useCallback<ShiftContextValue["startShift"]>(
    async (input) => {
      const meta: ShiftMeta = {
        ...input,
        shiftId: genId("SHIFT"),
        startedAt: Date.now(),
      };
      setDraft({ meta, nozzles: [] });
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

  const value = useMemo<ShiftContextValue>(
    () => ({
      draft,
      hydrated,
      startShift,
      endShift,
      addNozzle,
      updateNozzle,
      removeNozzle,
    }),
    [draft, hydrated, startShift, endShift, addNozzle, updateNozzle, removeNozzle],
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
