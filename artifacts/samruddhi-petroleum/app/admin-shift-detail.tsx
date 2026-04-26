import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import AdminTopBar from "@/components/AdminTopBar";
import { useColors } from "@/hooks/useColors";
import { useSession } from "@/contexts/SessionContext";
import {
  computeNozzleTotals,
  useShift,
} from "@/contexts/ShiftContext";
import { formatDateTime, formatINR, formatQty } from "@/utils/format";

export default function AdminShiftDetailScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { getShift, reviewShift } = useShift();
  const { user } = useSession();

  const snap = useMemo(
    () => (params.id ? getShift(params.id) : null),
    [getShift, params.id],
  );

  const [reviewNote, setReviewNote] = useState("");

  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  if (!snap) {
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
          Shift not found
        </Text>
        <Pressable
          onPress={() => router.replace("/admin-shifts")}
          style={[styles.smallCta, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.smallCtaText}>Back to All Shifts</Text>
        </Pressable>
      </View>
    );
  }

  const isShort = snap.difference > 0.005;
  const isExcess = snap.difference < -0.005;
  const diffLabel = isShort ? "Shortfall" : isExcess ? "Excess" : "Balanced";
  const diffColor = isShort ? "#dc2626" : isExcess ? "#d97706" : colors.primary;
  const diffBg = isShort ? "#fef2f2" : isExcess ? "#fffbeb" : "#ecfdf5";

  const reviewer = user?.userId ?? "ADMIN";
  const isPending = snap.status === "pending";

  const handleReview = (decision: "approved" | "rejected") => {
    Alert.alert(
      decision === "approved" ? "Approve shift?" : "Reject shift?",
      `${snap.meta.shiftId}\nDSM: ${snap.meta.dsmId}`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: decision === "approved" ? "Approve" : "Reject",
          style: decision === "approved" ? "default" : "destructive",
          onPress: () => {
            if (Platform.OS !== "web") {
              Haptics.notificationAsync(
                decision === "approved"
                  ? Haptics.NotificationFeedbackType.Success
                  : Haptics.NotificationFeedbackType.Warning,
              );
            }
            reviewShift(
              snap.meta.shiftId,
              decision,
              reviewer,
              reviewNote.trim() || undefined,
            );
            router.back();
          },
        },
      ],
    );
  };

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
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AdminTopBar label="Admin" title="Shift Detail" />

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        <View style={[styles.bigStat, { backgroundColor: diffBg }]}>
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
          <Text style={[styles.bigStatLabel, { color: diffColor }]}>
            {diffLabel}
          </Text>
          <Text style={[styles.bigStatValue, { color: diffColor }]}>
            {formatINR(Math.abs(snap.difference))}
          </Text>
          <Text style={[styles.bigStatHint, { color: colors.mutedForeground }]}>
            Sales {formatINR(snap.totalSales)} · Collected{" "}
            {formatINR(snap.totalCollections)}
          </Text>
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
          <Row label="Shift ID" value={snap.meta.shiftId} mono />
          <Row label="DSM" value={snap.meta.dsmId} />
          <Row label="Shift" value={`Shift ${snap.meta.shiftNumber}`} />
          <Row
            label="Date / Time In"
            value={`${snap.meta.dateIn} ${snap.meta.timeIn}`}
          />
          <Row label="QR / Scanner" value={snap.meta.qrScannerNo} />
          <Row label="Submitted" value={formatDateTime(snap.submittedAt)} />
          {snap.reviewedBy ? (
            <>
              <Row
                label={
                  snap.status === "approved"
                    ? "Approved By"
                    : snap.status === "rejected"
                      ? "Rejected By"
                      : "Reviewed By"
                }
                value={snap.reviewedBy}
              />
              <Row
                label="Reviewed"
                value={
                  snap.reviewedAt ? formatDateTime(snap.reviewedAt) : "—"
                }
              />
            </>
          ) : null}
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Section A · Nozzle Readings ({snap.nozzles.length})
        </Text>
        {snap.nozzles.length === 0 ? (
          <View
            style={[
              styles.emptyInline,
              { borderColor: colors.border, backgroundColor: "#fafafa" },
            ]}
          >
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              No nozzle entries.
            </Text>
          </View>
        ) : (
          snap.nozzles.map((n) => {
            const t = computeNozzleTotals(n);
            return (
              <View
                key={n.id}
                style={[
                  styles.nozzleCard,
                  { borderColor: colors.border, backgroundColor: "#ffffff" },
                ]}
              >
                <View style={styles.nozzleHeader}>
                  <Text
                    style={[styles.nozzleTitle, { color: colors.foreground }]}
                  >
                    Point {n.pointNo} · {n.fuel}
                  </Text>
                  <Text style={[styles.nozzleAmt, { color: colors.primary }]}>
                    {formatINR(t.amount)}
                  </Text>
                </View>
                <View style={styles.nozzleGrid}>
                  <NozzleCell
                    label="Opening"
                    value={n.opening !== null ? formatQty(n.opening) : "—"}
                  />
                  <NozzleCell
                    label="Closing"
                    value={n.closing !== null ? formatQty(n.closing) : "—"}
                  />
                  <NozzleCell
                    label="Rate"
                    value={n.rate !== null ? `₹ ${formatQty(n.rate)}` : "—"}
                  />
                  <NozzleCell label="Qty (L)" value={formatQty(t.qty)} />
                </View>
              </View>
            );
          })
        )}

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Section B · Collections
        </Text>
        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <Row label="Cash" value={formatINR(snap.collections.cash ?? 0)} />
          <Row label="UPI / QR" value={formatINR(snap.collections.upi ?? 0)} />
          <Row label="Card (POS)" value={formatINR(snap.collections.card ?? 0)} />
          <View style={styles.divider} />
          <Text style={[styles.subHeading, { color: colors.foreground }]}>
            Credit Sales ({snap.collections.creditEntries.length})
          </Text>
          {snap.collections.creditEntries.length === 0 ? (
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              No credit entries.
            </Text>
          ) : (
            snap.collections.creditEntries.map((c) => (
              <Row
                key={c.id}
                label={c.customer || "—"}
                value={formatINR(c.amount ?? 0)}
              />
            ))
          )}
          <View style={styles.divider} />
          <Row
            label="Total Collections [B]"
            value={formatINR(snap.totalCollections)}
            strong
          />
        </View>

        {snap.collections.notes ? (
          <View
            style={[
              styles.card,
              { borderColor: colors.border, backgroundColor: "#ffffff" },
            ]}
          >
            <Text style={[styles.subHeading, { color: colors.foreground }]}>
              DSM Notes
            </Text>
            <Text style={[styles.notesText, { color: colors.mutedForeground }]}>
              {snap.collections.notes}
            </Text>
          </View>
        ) : null}

        {snap.reviewNote ? (
          <View
            style={[
              styles.card,
              { borderColor: colors.border, backgroundColor: "#ffffff" },
            ]}
          >
            <Text style={[styles.subHeading, { color: colors.foreground }]}>
              Review Note
            </Text>
            <Text style={[styles.notesText, { color: colors.mutedForeground }]}>
              {snap.reviewNote}
            </Text>
          </View>
        ) : null}

        {isPending ? (
          <>
            <Text
              style={[styles.sectionLabel, { color: colors.mutedForeground }]}
            >
              Review Note (optional)
            </Text>
            <View
              style={[
                styles.notesWrap,
                { borderColor: colors.border, backgroundColor: "#ffffff" },
              ]}
            >
              <TextInput
                value={reviewNote}
                onChangeText={setReviewNote}
                placeholder="Add a comment for the DSM…"
                placeholderTextColor="#9ca3af"
                multiline
                style={[styles.notesInput, { color: colors.foreground }]}
              />
            </View>

            <View style={styles.actionsRow}>
              <Pressable
                onPress={() => handleReview("rejected")}
                style={({ pressed }) => [
                  styles.rejectBtn,
                  { opacity: pressed ? 0.85 : 1 },
                ]}
              >
                <Feather name="x" size={18} color="#ffffff" />
                <Text style={styles.actionText}>Reject</Text>
              </Pressable>
              <Pressable
                onPress={() => handleReview("approved")}
                style={({ pressed }) => [
                  styles.approveBtn,
                  {
                    backgroundColor: colors.primary,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}
              >
                <Feather name="check" size={18} color="#ffffff" />
                <Text style={styles.actionText}>Approve</Text>
              </Pressable>
            </View>
          </>
        ) : null}
      </KeyboardAwareScrollView>
    </View>
  );
}

function Row({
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
    <View style={styles.row}>
      <Text
        style={[
          styles.rowLabel,
          { color: colors.mutedForeground },
          strong && { color: colors.foreground, fontFamily: "Inter_700Bold" },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          styles.rowValue,
          { color: colors.foreground },
          strong && { fontSize: 15 },
          mono && { fontFamily: "Inter_500Medium", fontSize: 12 },
        ]}
      >
        {value}
      </Text>
    </View>
  );
}

function NozzleCell({ label, value }: { label: string; value: string }) {
  const colors = useColors();
  return (
    <View style={styles.nozzleCell}>
      <Text style={[styles.nozzleCellLabel, { color: colors.mutedForeground }]}>
        {label}
      </Text>
      <Text style={[styles.nozzleCellValue, { color: colors.foreground }]}>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  scrollContent: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },

  bigStat: {
    borderRadius: 20,
    paddingHorizontal: 18,
    paddingVertical: 22,
    alignItems: "center",
  },
  statusChip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 8,
  },
  statusText: {
    fontFamily: "Inter_700Bold",
    fontSize: 10.5,
    letterSpacing: 0.5,
  },
  bigStatLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1,
    textTransform: "uppercase",
  },
  bigStatValue: {
    fontFamily: "Inter_800ExtraBold",
    fontSize: 30,
    marginTop: 4,
    letterSpacing: 0.3,
  },
  bigStatHint: {
    fontFamily: "Inter_500Medium",
    fontSize: 12.5,
    marginTop: 6,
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
  divider: { height: 1, backgroundColor: "#eef0ee", marginVertical: 8 },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
    gap: 12,
  },
  rowLabel: { fontFamily: "Inter_500Medium", fontSize: 13, flexShrink: 1 },
  rowValue: { fontFamily: "Inter_700Bold", fontSize: 14, textAlign: "right" },

  subHeading: {
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    marginTop: 2,
    marginBottom: 4,
  },

  emptyInline: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    alignItems: "center",
  },
  emptySub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
  },
  emptyTitle: { fontFamily: "Inter_700Bold", fontSize: 16, marginTop: 8 },

  nozzleCard: {
    borderWidth: 1,
    borderRadius: 16,
    padding: 14,
    gap: 12,
  },
  nozzleHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  nozzleTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  nozzleAmt: { fontFamily: "Inter_800ExtraBold", fontSize: 15 },
  nozzleGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  nozzleCell: { flexBasis: "48%" },
  nozzleCellLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  nozzleCellValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    marginTop: 3,
  },

  notesText: { fontFamily: "Inter_500Medium", fontSize: 13.5, lineHeight: 19 },

  notesWrap: {
    borderWidth: 1,
    borderRadius: 14,
    padding: 12,
    minHeight: 80,
  },
  notesInput: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    minHeight: 60,
    textAlignVertical: "top",
  },

  actionsRow: { flexDirection: "row", gap: 10, marginTop: 4 },
  approveBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  rejectBtn: {
    flex: 1,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#dc2626",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  actionText: { color: "#ffffff", fontFamily: "Inter_700Bold", fontSize: 15 },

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
