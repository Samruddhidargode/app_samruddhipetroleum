import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useShift, type ShiftSnapshot } from "@/contexts/ShiftContext";
import { formatDateTime, formatINR } from "@/utils/format";

export default function ShiftHistoryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { history } = useShift();

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + 12 + webTopInset,
            backgroundColor: "#0c2818",
          },
        ]}
      >
        <View style={styles.topBarRow}>
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.topBarBack}
          >
            <Feather name="arrow-left" size={20} color="#ffffff" />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text style={styles.topBarLabel}>History</Text>
            <Text style={styles.topBarTitle}>Past Shifts</Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        {history.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: colors.border, backgroundColor: "#fafafa" },
            ]}
          >
            <Feather name="clock" size={26} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No shifts yet
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Submitted shifts will appear here.
            </Text>
          </View>
        ) : (
          history.map((snap) => <ShiftRow key={snap.meta.shiftId} snap={snap} />)
        )}
      </ScrollView>
    </View>
  );
}

function ShiftRow({ snap }: { snap: ShiftSnapshot }) {
  const colors = useColors();
  const isShort = snap.difference > 0.005;
  const isExcess = snap.difference < -0.005;
  const statusLabel = isShort ? "Shortfall" : isExcess ? "Excess" : "Balanced";
  const statusColor = isShort ? "#dc2626" : isExcess ? "#d97706" : colors.primary;
  const statusBg = isShort ? "#fef2f2" : isExcess ? "#fffbeb" : "#ecfdf5";

  return (
    <View
      style={[
        styles.card,
        { borderColor: colors.border, backgroundColor: "#ffffff" },
      ]}
    >
      <View style={styles.cardHeader}>
        <View>
          <Text style={[styles.shiftNo, { color: colors.foreground }]}>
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
            {statusLabel}
          </Text>
        </View>
      </View>

      <View style={styles.metricsRow}>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
            Sales [A]
          </Text>
          <Text style={[styles.metricValue, { color: colors.foreground }]}>
            {formatINR(snap.totalSales)}
          </Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
            Collected [B]
          </Text>
          <Text style={[styles.metricValue, { color: colors.foreground }]}>
            {formatINR(snap.totalCollections)}
          </Text>
        </View>
        <View style={styles.metric}>
          <Text style={[styles.metricLabel, { color: colors.mutedForeground }]}>
            Diff
          </Text>
          <Text style={[styles.metricValue, { color: statusColor }]}>
            {formatINR(Math.abs(snap.difference))}
          </Text>
        </View>
      </View>

      <Text style={[styles.shiftIdText, { color: colors.mutedForeground }]}>
        {snap.meta.shiftId}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  topBar: {
    paddingHorizontal: 20,
    paddingBottom: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  topBarRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  topBarBack: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },
  topBarLabel: {
    color: "rgba(255,255,255,0.7)",
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.6,
    textTransform: "uppercase",
  },
  topBarTitle: {
    color: "#ffffff",
    fontFamily: "Inter_700Bold",
    fontSize: 17,
    marginTop: 2,
  },

  scrollContent: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },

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
    justifyContent: "space-between",
    alignItems: "center",
  },
  shiftNo: { fontFamily: "Inter_700Bold", fontSize: 15 },
  shiftMeta: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },

  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  statusText: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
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

  shiftIdText: { fontFamily: "Inter_500Medium", fontSize: 11 },
});
