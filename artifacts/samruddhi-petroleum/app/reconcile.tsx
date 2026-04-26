import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import {
  computeCreditTotal,
  computeRunningSales,
  computeTotalCollections,
  useShift,
} from "@/contexts/ShiftContext";
import { formatINR } from "@/utils/format";

export default function ReconcileScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { draft, submitShift } = useShift();
  const [submitting, setSubmitting] = useState(false);

  const totals = useMemo(() => {
    if (!draft) return null;
    const sales = computeRunningSales(draft.nozzles);
    const collected = computeTotalCollections(draft.collections);
    const credit = computeCreditTotal(draft.collections.creditEntries);
    return {
      sales,
      collected,
      credit,
      cash: draft.collections.cash ?? 0,
      upi: draft.collections.upi ?? 0,
      card: draft.collections.card ?? 0,
      diff: sales - collected,
    };
  }, [draft]);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  if (!draft || !totals) {
    return (
      <View
        style={[
          styles.root,
          {
            backgroundColor: colors.background,
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
          },
        ]}
      >
        <Feather name="alert-circle" size={28} color={colors.mutedForeground} />
        <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
          No active shift
        </Text>
        <Pressable
          onPress={() => router.replace("/start-shift")}
          style={[styles.smallCta, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.smallCtaText}>Go to Start Shift</Text>
        </Pressable>
      </View>
    );
  }

  const isShortfall = totals.diff > 0.005;
  const isExcess = totals.diff < -0.005;
  const isBalanced = !isShortfall && !isExcess;

  const handleSubmit = async () => {
    if (submitting) return;

    if (draft.nozzles.length === 0) {
      Alert.alert(
        "Add nozzle readings",
        "Please record at least one point entry before submitting.",
      );
      return;
    }

    Alert.alert(
      "Submit shift?",
      `Total Sales [A]: ${formatINR(totals.sales)}\nCollections [B]: ${formatINR(totals.collected)}\nDifference: ${formatINR(Math.abs(totals.diff))} ${
        isShortfall ? "(Shortfall)" : isExcess ? "(Excess)" : "(Balanced)"
      }\n\nThis will close the shift.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Submit",
          style: "default",
          onPress: async () => {
            setSubmitting(true);
            try {
              if (Platform.OS !== "web") {
                Haptics.notificationAsync(
                  Haptics.NotificationFeedbackType.Success,
                );
              }
              const snap = await submitShift();
              if (snap) {
                router.replace({
                  pathname: "/shift-submitted",
                  params: { id: snap.meta.shiftId },
                });
              }
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const diffLabel = isBalanced
    ? "Balanced"
    : isShortfall
      ? "Shortfall"
      : "Excess";
  const diffColor = isBalanced
    ? colors.primary
    : isShortfall
      ? "#dc2626"
      : "#d97706";
  const diffBg = isBalanced ? "#ecfdf5" : isShortfall ? "#fef2f2" : "#fffbeb";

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
            <Text style={styles.topBarLabel}>Section C · Reconcile</Text>
            <Text style={styles.topBarTitle}>
              Shift {draft.meta.shiftNumber} · {draft.meta.dsmId}
            </Text>
          </View>
        </View>
      </View>

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        <View style={[styles.bigStat, { backgroundColor: diffBg }]}>
          <Text style={[styles.bigStatLabel, { color: diffColor }]}>
            {diffLabel}
          </Text>
          <Text style={[styles.bigStatValue, { color: diffColor }]}>
            {formatINR(Math.abs(totals.diff))}
          </Text>
          <Text style={[styles.bigStatHint, { color: colors.mutedForeground }]}>
            {isBalanced
              ? "Sales match collections."
              : isShortfall
                ? "Collections are less than sales."
                : "Collections are more than sales."}
          </Text>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Summary
        </Text>

        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <SummaryRow
            label="Total Sales [A]"
            value={formatINR(totals.sales)}
            strong
          />
          <View style={styles.divider} />
          <SummaryRow label="Cash" value={formatINR(totals.cash)} />
          <SummaryRow label="UPI / QR" value={formatINR(totals.upi)} />
          <SummaryRow label="Card (POS)" value={formatINR(totals.card)} />
          <SummaryRow label="Credit Sales" value={formatINR(totals.credit)} />
          <View style={styles.divider} />
          <SummaryRow
            label="Total Collections [B]"
            value={formatINR(totals.collected)}
            strong
          />
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Shift Details
        </Text>

        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <SummaryRow label="Shift ID" value={draft.meta.shiftId} mono />
          <SummaryRow label="DSM" value={draft.meta.dsmId} />
          <SummaryRow
            label="Shift Number"
            value={`Shift ${draft.meta.shiftNumber}`}
          />
          <SummaryRow
            label="Date / Time In"
            value={`${draft.meta.dateIn} ${draft.meta.timeIn}`}
          />
          <SummaryRow label="QR / Scanner" value={draft.meta.qrScannerNo} />
          <SummaryRow
            label="Nozzle Entries"
            value={String(draft.nozzles.length)}
          />
        </View>

        {draft.collections.notes ? (
          <View
            style={[
              styles.card,
              { borderColor: colors.border, backgroundColor: "#ffffff" },
            ]}
          >
            <Text style={[styles.notesLabel, { color: colors.mutedForeground }]}>
              Notes
            </Text>
            <Text style={[styles.notesText, { color: colors.foreground }]}>
              {draft.collections.notes}
            </Text>
          </View>
        ) : null}

        <Pressable
          onPress={handleSubmit}
          disabled={submitting}
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor: colors.primary,
              opacity: pressed || submitting ? 0.85 : 1,
            },
          ]}
        >
          <Feather name="check" size={18} color="#ffffff" />
          <Text style={styles.ctaText}>
            {submitting ? "Submitting…" : "Submit Shift"}
          </Text>
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

function SummaryRow({
  label,
  value,
  strong,
  mono,
}: {
  label: string;
  value: string;
  strong?: boolean;
  mono?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={styles.summaryRow}>
      <Text
        style={[
          styles.summaryLabel,
          { color: colors.mutedForeground },
          strong && { color: colors.foreground, fontFamily: "Inter_700Bold" },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.summaryValue,
          { color: colors.foreground },
          strong && { fontSize: 16 },
          mono && { fontFamily: "Inter_500Medium", fontSize: 12 },
        ]}
      >
        {value}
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

  bigStat: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 22,
    alignItems: "center",
    marginBottom: 4,
  },
  bigStatLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  bigStatValue: {
    fontFamily: "Inter_800ExtraBold",
    fontSize: 32,
    marginTop: 6,
    letterSpacing: 0.3,
  },
  bigStatHint: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 4,
    textAlign: "center",
  },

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
  divider: {
    height: 1,
    backgroundColor: "#eef0ee",
    marginVertical: 8,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
    gap: 12,
  },
  summaryLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    flexShrink: 1,
  },
  summaryValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    textAlign: "right",
  },

  notesLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11.5,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginBottom: 6,
  },
  notesText: { fontFamily: "Inter_500Medium", fontSize: 14, lineHeight: 20 },

  cta: {
    height: 54,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 4,
  },
  ctaText: {
    color: "#ffffff",
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    letterSpacing: 0.3,
  },

  emptyTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    marginTop: 8,
  },
  smallCta: {
    marginTop: 12,
    paddingHorizontal: 18,
    height: 44,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
  },
  smallCtaText: {
    color: "#ffffff",
    fontFamily: "Inter_700Bold",
    fontSize: 14,
  },
});
