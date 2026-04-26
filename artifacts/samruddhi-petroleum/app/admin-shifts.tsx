import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AdminTopBar from "@/components/AdminTopBar";
import { useColors } from "@/hooks/useColors";
import {
  useShift,
  type ShiftSnapshot,
  type ShiftStatus,
} from "@/contexts/ShiftContext";
import { formatDateTime, formatINR } from "@/utils/format";

type Filter = "all" | ShiftStatus;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "pending", label: "Pending" },
  { id: "approved", label: "Approved" },
  { id: "rejected", label: "Rejected" },
];

export default function AdminShiftsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { history } = useShift();
  const [filter, setFilter] = useState<Filter>("all");

  const filtered = useMemo(() => {
    if (filter === "all") return history;
    return history.filter((s) => s.status === filter);
  }, [history, filter]);

  const counts = useMemo(() => {
    const map: Record<Filter, number> = {
      all: history.length,
      pending: 0,
      approved: 0,
      rejected: 0,
    };
    for (const s of history) map[s.status] += 1;
    return map;
  }, [history]);

  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AdminTopBar label="Admin" title="All Shifts" />

      <View style={styles.filterBar}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 8, paddingHorizontal: 18 }}
        >
          {FILTERS.map((f) => {
            const active = filter === f.id;
            return (
              <Pressable
                key={f.id}
                onPress={() => setFilter(f.id)}
                style={[
                  styles.filterChip,
                  active && {
                    backgroundColor: colors.primary,
                    borderColor: colors.primary,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? "#ffffff" : colors.foreground },
                  ]}
                >
                  {f.label} · {counts[f.id]}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        {filtered.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: colors.border, backgroundColor: "#fafafa" },
            ]}
          >
            <Feather name="inbox" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No shifts to show
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Submitted shifts will appear here for review.
            </Text>
          </View>
        ) : (
          filtered.map((snap) => (
            <ShiftRow
              key={snap.meta.shiftId}
              snap={snap}
              onPress={() =>
                router.push({
                  pathname: "/admin-shift-detail",
                  params: { id: snap.meta.shiftId },
                })
              }
            />
          ))
        )}
      </ScrollView>
    </View>
  );
}

function ShiftRow({
  snap,
  onPress,
}: {
  snap: ShiftSnapshot;
  onPress: () => void;
}) {
  const colors = useColors();
  const isShort = snap.difference > 0.005;
  const isExcess = snap.difference < -0.005;
  const diffLabel = isShort ? "Shortfall" : isExcess ? "Excess" : "Balanced";
  const diffColor = isShort ? "#dc2626" : isExcess ? "#d97706" : colors.primary;

  const statusColor =
    snap.status === "approved"
      ? colors.primary
      : snap.status === "rejected"
        ? "#dc2626"
        : "#d97706";
  const statusBg =
    snap.status === "approved"
      ? "#ecfdf5"
      : snap.status === "rejected"
        ? "#fef2f2"
        : "#fffbeb";

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          borderColor: colors.border,
          backgroundColor: "#ffffff",
          opacity: pressed ? 0.95 : 1,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.shiftTitle, { color: colors.foreground }]}>
            Shift {snap.meta.shiftNumber} · {snap.meta.dsmId}
          </Text>
          <Text style={[styles.shiftMeta, { color: colors.mutedForeground }]}>
            {formatDateTime(snap.submittedAt)}
          </Text>
        </View>

        <View
          style={[
            styles.statusChip,
            { backgroundColor: statusBg, borderColor: statusColor },
          ]}
        >
          <Text style={[styles.statusText, { color: statusColor }]}>
            {snap.status.toUpperCase()}
          </Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
            Sales
          </Text>
          <Text style={[styles.metricValue, { color: colors.foreground }]}>
            {formatINR(snap.totalSales)}
          </Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
            Collected
          </Text>
          <Text style={[styles.metricValue, { color: colors.foreground }]}>
            {formatINR(snap.totalCollections)}
          </Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
            {diffLabel}
          </Text>
          <Text style={[styles.metricValue, { color: diffColor }]}>
            {formatINR(Math.abs(snap.difference))}
          </Text>
        </View>
      </View>

      <View style={styles.footerRow}>
        <Text style={[styles.shiftIdText, { color: colors.mutedForeground }]}>
          {snap.meta.shiftId}
        </Text>
        <Feather name="chevron-right" size={16} color={colors.mutedForeground} />
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  filterBar: {
    paddingTop: 14,
    paddingBottom: 6,
  },
  filterChip: {
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  filterText: { fontFamily: "Inter_600SemiBold", fontSize: 12.5 },

  scrollContent: { paddingHorizontal: 18, paddingTop: 8, gap: 12 },

  emptyCard: {
    alignItems: "center",
    gap: 6,
    paddingVertical: 32,
    paddingHorizontal: 24,
    borderWidth: 1,
    borderRadius: 18,
  },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 16, marginTop: 6 },
  emptySub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
  },

  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 14,
    gap: 12,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  shiftTitle: { fontFamily: "Inter_700Bold", fontSize: 15 },
  shiftMeta: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontFamily: "Inter_700Bold",
    fontSize: 10.5,
    letterSpacing: 0.4,
  },
  metricsRow: { flexDirection: "row", gap: 10 },
  metric: { flex: 1 },
  metricLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  metricValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    marginTop: 4,
  },
  footerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  shiftIdText: { fontFamily: "Inter_500Medium", fontSize: 11 },
});
