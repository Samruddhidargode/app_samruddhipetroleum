import React, { useMemo } from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AdminTopBar from "@/components/AdminTopBar";
import { useColors } from "@/hooks/useColors";
import {
  computeNozzleTotals,
  useShift,
} from "@/contexts/ShiftContext";
import { formatINR, formatQty } from "@/utils/format";

function dayKey(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => (n < 10 ? `0${n}` : `${n}`);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function shortDayLabel(ts: number): string {
  const d = new Date(ts);
  return d.toLocaleDateString("en-IN", { weekday: "short" });
}

export default function AdminAnalyticsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { history } = useShift();

  const data = useMemo(() => {
    const totalSales = history.reduce((sum, s) => sum + s.totalSales, 0);
    const totalCollected = history.reduce(
      (sum, s) => sum + s.totalCollections,
      0,
    );
    const shortfalls = history.filter((s) => s.difference > 0.005).length;

    let msAmount = 0;
    let hsdAmount = 0;
    let msQty = 0;
    let hsdQty = 0;
    for (const s of history) {
      for (const n of s.nozzles) {
        const t = computeNozzleTotals(n);
        if (n.fuel === "MS") {
          msAmount += t.amount;
          msQty += t.qty;
        } else {
          hsdAmount += t.amount;
          hsdQty += t.qty;
        }
      }
    }

    const dsmTotals = new Map<string, { sales: number; shifts: number }>();
    for (const s of history) {
      const cur = dsmTotals.get(s.meta.dsmId) ?? { sales: 0, shifts: 0 };
      cur.sales += s.totalSales;
      cur.shifts += 1;
      dsmTotals.set(s.meta.dsmId, cur);
    }
    const topDsms = [...dsmTotals.entries()]
      .map(([dsm, v]) => ({ dsm, ...v }))
      .sort((a, b) => b.sales - a.sales)
      .slice(0, 5);

    const days: { key: string; label: string; ts: number; sales: number }[] = [];
    const now = Date.now();
    for (let i = 6; i >= 0; i--) {
      const ts = now - i * 86400000;
      days.push({
        key: dayKey(ts),
        label: shortDayLabel(ts),
        ts,
        sales: 0,
      });
    }
    const dayMap = new Map(days.map((d) => [d.key, d]));
    for (const s of history) {
      const k = dayKey(s.submittedAt);
      const bucket = dayMap.get(k);
      if (bucket) bucket.sales += s.totalSales;
    }
    const maxDaySales = Math.max(1, ...days.map((d) => d.sales));

    return {
      totalSales,
      totalCollected,
      shortfalls,
      msAmount,
      hsdAmount,
      msQty,
      hsdQty,
      topDsms,
      days,
      maxDaySales,
    };
  }, [history]);

  const fuelTotal = data.msAmount + data.hsdAmount || 1;
  const msPct = (data.msAmount / fuelTotal) * 100;
  const hsdPct = (data.hsdAmount / fuelTotal) * 100;

  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AdminTopBar label="Admin" title="Analytics" />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        <View style={styles.kpiRow}>
          <Kpi label="Total Sales" value={formatINR(data.totalSales)} />
          <Kpi
            label="Collected"
            value={formatINR(data.totalCollected)}
            tint={colors.primary}
          />
        </View>
        <View style={styles.kpiRow}>
          <Kpi label="Shifts" value={String(history.length)} />
          <Kpi
            label="Shortfalls"
            value={String(data.shortfalls)}
            tint={data.shortfalls > 0 ? "#dc2626" : colors.foreground}
          />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Last 7 days
        </Text>
        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          {data.days.map((d) => {
            const pct = (d.sales / data.maxDaySales) * 100;
            return (
              <View key={d.key} style={styles.barRow}>
                <Text style={[styles.barLabel, { color: colors.foreground }]}>
                  {d.label}
                </Text>
                <View style={styles.barTrack}>
                  <View
                    style={[
                      styles.barFill,
                      {
                        width: `${pct}%`,
                        backgroundColor: colors.primary,
                      },
                    ]}
                  />
                </View>
                <Text style={[styles.barValue, { color: colors.foreground }]}>
                  {formatINR(d.sales)}
                </Text>
              </View>
            );
          })}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Sales by Fuel
        </Text>
        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <FuelBar
            label="MS (Petrol)"
            color="#1e88e5"
            pct={msPct}
            amount={data.msAmount}
            qty={data.msQty}
          />
          <FuelBar
            label="HSD (Diesel)"
            color={colors.primary}
            pct={hsdPct}
            amount={data.hsdAmount}
            qty={data.hsdQty}
          />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Top DSMs
        </Text>
        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          {data.topDsms.length === 0 ? (
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              No data yet.
            </Text>
          ) : (
            data.topDsms.map((d, idx) => (
              <View key={d.dsm} style={styles.dsmRow}>
                <View
                  style={[
                    styles.rankCircle,
                    {
                      backgroundColor: colors.accent,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[styles.rankText, { color: colors.primary }]}
                  >
                    {idx + 1}
                  </Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.dsmName, { color: colors.foreground }]}>
                    {d.dsm}
                  </Text>
                  <Text
                    style={[styles.dsmMeta, { color: colors.mutedForeground }]}
                  >
                    {d.shifts} shift{d.shifts === 1 ? "" : "s"}
                  </Text>
                </View>
                <Text style={[styles.dsmAmt, { color: colors.foreground }]}>
                  {formatINR(d.sales)}
                </Text>
              </View>
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

function Kpi({
  label,
  value,
  tint,
}: {
  label: string;
  value: string;
  tint?: string;
}) {
  const colors = useColors();
  return (
    <View
      style={[
        styles.kpi,
        { borderColor: colors.border, backgroundColor: "#ffffff" },
      ]}
    >
      <Text style={[styles.kpiLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <Text style={[styles.kpiValue, { color: tint ?? colors.foreground }]}>
        {value}
      </Text>
    </View>
  );
}

function FuelBar({
  label,
  color,
  pct,
  amount,
  qty,
}: {
  label: string;
  color: string;
  pct: number;
  amount: number;
  qty: number;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 6, marginVertical: 6 }}>
      <View style={styles.fuelHeader}>
        <Text style={[styles.fuelLabel, { color: colors.foreground }]}>
          {label}
        </Text>
        <Text style={[styles.fuelAmount, { color: colors.foreground }]}>
          {formatINR(amount)}
        </Text>
      </View>
      <View style={styles.fuelBarTrack}>
        <View
          style={[
            styles.fuelBarFill,
            { width: `${Math.max(2, pct)}%`, backgroundColor: color },
          ]}
        />
      </View>
      <Text style={[styles.fuelMeta, { color: colors.mutedForeground }]}>
        {pct.toFixed(1)}% · {formatQty(qty)} L
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  scrollContent: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },

  kpiRow: { flexDirection: "row", gap: 10 },
  kpi: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  kpiLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  kpiValue: { fontFamily: "Inter_800ExtraBold", fontSize: 18, marginTop: 4 },

  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11.5,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: 6,
  },

  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 6,
  },

  barRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  barLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    width: 36,
  },
  barTrack: {
    flex: 1,
    height: 12,
    borderRadius: 999,
    backgroundColor: "#f1f5f4",
    overflow: "hidden",
  },
  barFill: { height: "100%", borderRadius: 999 },
  barValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    minWidth: 80,
    textAlign: "right",
  },

  fuelHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  fuelLabel: { fontFamily: "Inter_700Bold", fontSize: 13 },
  fuelAmount: { fontFamily: "Inter_700Bold", fontSize: 13 },
  fuelBarTrack: {
    height: 14,
    borderRadius: 999,
    backgroundColor: "#f1f5f4",
    overflow: "hidden",
  },
  fuelBarFill: { height: "100%", borderRadius: 999 },
  fuelMeta: { fontFamily: "Inter_500Medium", fontSize: 11.5 },

  emptySub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
    paddingVertical: 8,
  },

  dsmRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 8,
  },
  rankCircle: {
    width: 30,
    height: 30,
    borderRadius: 999,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rankText: { fontFamily: "Inter_700Bold", fontSize: 12 },
  dsmName: { fontFamily: "Inter_700Bold", fontSize: 14 },
  dsmMeta: { fontFamily: "Inter_500Medium", fontSize: 11.5, marginTop: 2 },
  dsmAmt: { fontFamily: "Inter_700Bold", fontSize: 14 },
});
