import AsyncStorage from "@react-native-async-storage/async-storage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

export type Dsm = {
  id: string;
  code: string;
  name: string;
  phone: string;
  active: boolean;
  createdAt: number;
};

export type FuelRates = {
  MS: number;
  HSD: number;
  updatedAt: number;
};

export type StationInfo = {
  name: string;
  code: string;
  address: string;
  contact: string;
};

type AdminContextValue = {
  dsms: Dsm[];
  fuelRates: FuelRates;
  stationInfo: StationInfo;
  hydrated: boolean;
  addDsm: (input: Omit<Dsm, "id" | "createdAt" | "active">) => Dsm;
  updateDsm: (id: string, patch: Partial<Dsm>) => void;
  removeDsm: (id: string) => void;
  toggleDsmActive: (id: string) => void;
  updateRates: (patch: Partial<Omit<FuelRates, "updatedAt">>) => void;
  updateStation: (patch: Partial<StationInfo>) => void;
};

const KEY_DSMS = "samruddhi.admin.dsms.v1";
const KEY_RATES = "samruddhi.admin.rates.v1";
const KEY_STATION = "samruddhi.admin.station.v1";

const DEFAULT_DSMS: Dsm[] = [
  {
    id: "dsm-seed-1",
    code: "DSM-001",
    name: "Ramesh Patil",
    phone: "+91 98200 11111",
    active: true,
    createdAt: Date.now() - 86400000 * 90,
  },
  {
    id: "dsm-seed-2",
    code: "DSM-002",
    name: "Suresh More",
    phone: "+91 98200 22222",
    active: true,
    createdAt: Date.now() - 86400000 * 60,
  },
  {
    id: "dsm-seed-3",
    code: "DSM-003",
    name: "Anil Jadhav",
    phone: "+91 98200 33333",
    active: true,
    createdAt: Date.now() - 86400000 * 30,
  },
];

const DEFAULT_RATES: FuelRates = {
  MS: 105.5,
  HSD: 92.3,
  updatedAt: Date.now(),
};

const DEFAULT_STATION: StationInfo = {
  name: "Samruddhi Petroleum",
  code: "JBP-SMR-001",
  address: "Pune – Mumbai Highway, Maharashtra",
  contact: "+91 90000 55555",
};

function genId(prefix: string): string {
  return (
    prefix +
    "-" +
    Date.now().toString(36).toUpperCase() +
    "-" +
    Math.random().toString(36).slice(2, 6).toUpperCase()
  );
}

const AdminContext = createContext<AdminContextValue | undefined>(undefined);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [dsms, setDsms] = useState<Dsm[]>(DEFAULT_DSMS);
  const [fuelRates, setFuelRates] = useState<FuelRates>(DEFAULT_RATES);
  const [stationInfo, setStationInfo] = useState<StationInfo>(DEFAULT_STATION);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const [rawDsms, rawRates, rawStation] = await Promise.all([
          AsyncStorage.getItem(KEY_DSMS),
          AsyncStorage.getItem(KEY_RATES),
          AsyncStorage.getItem(KEY_STATION),
        ]);
        if (rawDsms) setDsms(JSON.parse(rawDsms) as Dsm[]);
        if (rawRates) setFuelRates(JSON.parse(rawRates) as FuelRates);
        if (rawStation) setStationInfo(JSON.parse(rawStation) as StationInfo);
      } catch {
        // ignore
      } finally {
        setHydrated(true);
      }
    })();
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEY_DSMS, JSON.stringify(dsms)).catch(() => {});
  }, [dsms, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEY_RATES, JSON.stringify(fuelRates)).catch(() => {});
  }, [fuelRates, hydrated]);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(KEY_STATION, JSON.stringify(stationInfo)).catch(
      () => {},
    );
  }, [stationInfo, hydrated]);

  const addDsm = useCallback<AdminContextValue["addDsm"]>((input) => {
    const dsm: Dsm = {
      ...input,
      id: genId("dsm"),
      active: true,
      createdAt: Date.now(),
    };
    setDsms((cur) => [...cur, dsm]);
    return dsm;
  }, []);

  const updateDsm = useCallback<AdminContextValue["updateDsm"]>(
    (id, patch) => {
      setDsms((cur) => cur.map((d) => (d.id === id ? { ...d, ...patch } : d)));
    },
    [],
  );

  const removeDsm = useCallback<AdminContextValue["removeDsm"]>((id) => {
    setDsms((cur) => cur.filter((d) => d.id !== id));
  }, []);

  const toggleDsmActive = useCallback<AdminContextValue["toggleDsmActive"]>(
    (id) => {
      setDsms((cur) =>
        cur.map((d) => (d.id === id ? { ...d, active: !d.active } : d)),
      );
    },
    [],
  );

  const updateRates = useCallback<AdminContextValue["updateRates"]>((patch) => {
    setFuelRates((cur) => ({ ...cur, ...patch, updatedAt: Date.now() }));
  }, []);

  const updateStation = useCallback<AdminContextValue["updateStation"]>(
    (patch) => {
      setStationInfo((cur) => ({ ...cur, ...patch }));
    },
    [],
  );

  const value = useMemo<AdminContextValue>(
    () => ({
      dsms,
      fuelRates,
      stationInfo,
      hydrated,
      addDsm,
      updateDsm,
      removeDsm,
      toggleDsmActive,
      updateRates,
      updateStation,
    }),
    [
      dsms,
      fuelRates,
      stationInfo,
      hydrated,
      addDsm,
      updateDsm,
      removeDsm,
      toggleDsmActive,
      updateRates,
      updateStation,
    ],
  );

  return (
    <AdminContext.Provider value={value}>{children}</AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error("useAdmin must be used inside <AdminProvider>");
  return ctx;
}
