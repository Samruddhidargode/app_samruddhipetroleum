import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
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

import { useColors } from "@/hooks/useColors";
import {
  computeNozzleTotals,
  computeRunningSales,
  type FuelType,
  type NozzleEntry,
  type PointNo,
  useShift,
} from "@/contexts/ShiftContext";

const POINTS: PointNo[] = [1, 2, 3, 4];
const FUEL_OPTIONS: FuelType[] = ["MS", "HSD"];

function formatINR(n: number): string {
  if (!Number.isFinite(n)) return "₹ 0";
  return "₹ " + n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function formatQty(n: number): string {
  if (!Number.isFinite(n)) return "0";
  return n.toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

function parseNumber(s: string): number | null {
  const trimmed = s.trim();
  if (trimmed === "") return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
}

export default function NozzleEntryScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { draft, addNozzle, updateNozzle, removeNozzle } = useShift();

  const runningSales = useMemo(
    () => (draft ? computeRunningSales(draft.nozzles) : 0),
    [draft],
  );

  if (!draft) {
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
        <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
          Start a shift to begin entering nozzle readings.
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

  const handleAdd = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    if (draft.nozzles.length >= 4) {
      Alert.alert("All points added", "Only 4 points are configured (DU1, DU2).");
      return;
    }
    addNozzle();
  };

  const handleRemove = (id: string) => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    removeNozzle(id);
  };

  const handleNext = () => {
    if (draft.nozzles.length === 0) {
      Alert.alert(
        "Add at least one entry",
        "Tap Add Point to record a nozzle reading first.",
      );
      return;
    }
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    router.push("/collections");
  };

  const handleBack = () => router.back();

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
            onPress={handleBack}
            hitSlop={12}
            style={styles.topBarBack}
            testID="back-btn"
          >
            <Feather name="arrow-left" size={20} color="#ffffff" />
          </Pressable>

          <View style={{ flex: 1 }}>
            <Text style={styles.topBarLabel}>Section A · Nozzle Readings</Text>
            <Text style={styles.topBarTitle}>
              Shift {draft.meta.shiftNumber} · {draft.meta.dsmId}
            </Text>
          </View>
        </View>

        <View style={styles.salesPill}>
          <Text style={styles.salesPillLabel}>Running Sales</Text>
          <Text style={styles.salesPillValue}>{formatINR(runningSales)}</Text>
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
        {draft.nozzles.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: colors.border, backgroundColor: "#fafafa" },
            ]}
          >
            <Feather name="droplet" size={22} color={colors.mutedForeground} />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No point entries yet
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Tap “Add Point” to record an opening and closing reading.
            </Text>
          </View>
        ) : null}

        {draft.nozzles.map((entry, idx) => (
          <NozzleCard
            key={entry.id}
            index={idx + 1}
            entry={entry}
            onChange={(patch) => updateNozzle(entry.id, patch)}
            onRemove={() => handleRemove(entry.id)}
          />
        ))}

        <Pressable
          onPress={handleAdd}
          style={({ pressed }) => [
            styles.addBtn,
            {
              borderColor: colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
          testID="add-point-btn"
        >
          <Feather name="plus-circle" size={18} color={colors.primary} />
          <Text style={[styles.addBtnText, { color: colors.primary }]}>
            Add Point
          </Text>
        </Pressable>

        <View style={styles.totalsCard}>
          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>Total Entries</Text>
            <Text style={styles.totalsValue}>{draft.nozzles.length}</Text>
          </View>
          <View style={styles.totalsDivider} />
          <View style={styles.totalsRow}>
            <Text style={[styles.totalsLabel, { fontSize: 14 }]}>
              Total Sales [A]
            </Text>
            <Text style={[styles.totalsValue, { fontSize: 20 }]}>
              {formatINR(runningSales)}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handleNext}
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor: colors.primary,
              opacity: pressed ? 0.9 : 1,
            },
          ]}
          testID="next-section-btn"
        >
          <Text style={styles.ctaText}>Save & Continue</Text>
          <Feather name="arrow-right" size={18} color="#ffffff" />
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

function NozzleCard({
  index,
  entry,
  onChange,
  onRemove,
}: {
  index: number;
  entry: NozzleEntry;
  onChange: (patch: Partial<NozzleEntry>) => void;
  onRemove: () => void;
}) {
  const colors = useColors();
  const totals = computeNozzleTotals(entry);

  return (
    <View
      style={[
        styles.card,
        { borderColor: colors.border, backgroundColor: "#ffffff" },
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.cardHeaderLeft}>
          <View
            style={[
              styles.cardIndex,
              { backgroundColor: colors.accent, borderColor: colors.primary },
            ]}
          >
            <Text style={[styles.cardIndexText, { color: colors.primary }]}>
              #{index}
            </Text>
          </View>
          <Text style={[styles.cardTitle, { color: colors.foreground }]}>
            Point Entry
          </Text>
        </View>
        <Pressable onPress={onRemove} hitSlop={10} style={styles.removeBtn}>
          <Feather name="trash-2" size={16} color={colors.destructive} />
        </Pressable>
      </View>

      <View style={styles.fieldRow}>
        <View style={[styles.field, { flex: 1 }]}>
          <Text style={[styles.label, { color: colors.foreground }]}>
            Point No
          </Text>
          <View style={styles.choiceRow}>
            {POINTS.map((p) => {
              const active = entry.pointNo === p;
              return (
                <Pressable
                  key={p}
                  onPress={() => onChange({ pointNo: p })}
                  style={[
                    styles.choiceChip,
                    active && {
                      backgroundColor: colors.primary,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.choiceChipText,
                      { color: active ? "#ffffff" : colors.foreground },
                    ]}
                  >
                    {p}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.foreground }]}>Fuel</Text>
        <View style={styles.choiceRow}>
          {FUEL_OPTIONS.map((f) => {
            const active = entry.fuel === f;
            const isMS = f === "MS";
            const activeColor = isMS ? "#1e88e5" : colors.primary;
            return (
              <Pressable
                key={f}
                onPress={() => onChange({ fuel: f })}
                style={[
                  styles.fuelChip,
                  active && {
                    backgroundColor: activeColor,
                    borderColor: activeColor,
                  },
                ]}
              >
                <Feather
                  name="droplet"
                  size={13}
                  color={active ? "#ffffff" : colors.mutedForeground}
                />
                <Text
                  style={[
                    styles.fuelChipText,
                    { color: active ? "#ffffff" : colors.foreground },
                  ]}
                >
                  {f}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <View style={styles.fieldRow}>
        <NumberField
          label="Opening"
          value={entry.opening}
          onChange={(v) => onChange({ opening: v })}
          placeholder="0.00"
        />
        <NumberField
          label="Closing"
          value={entry.closing}
          onChange={(v) => onChange({ closing: v })}
          placeholder="0.00"
        />
      </View>

      <NumberField
        label="Rate (₹/L)"
        value={entry.rate}
        onChange={(v) => onChange({ rate: v })}
        placeholder="0.00"
      />

      <View
        style={[
          styles.calcStrip,
          { backgroundColor: colors.accent, borderColor: colors.primary },
        ]}
      >
        <View style={styles.calcCell}>
          <Text style={[styles.calcLabel, { color: colors.mutedForeground }]}>
            Quantity (L)
          </Text>
          <Text style={[styles.calcValue, { color: colors.accentForeground }]}>
            {formatQty(totals.qty)}
          </Text>
        </View>
        <View style={styles.calcDivider} />
        <View style={styles.calcCell}>
          <Text style={[styles.calcLabel, { color: colors.mutedForeground }]}>
            Amount
          </Text>
          <Text style={[styles.calcValue, { color: colors.accentForeground }]}>
            {formatINR(totals.amount)}
          </Text>
        </View>
      </View>
    </View>
  );
}

function NumberField({
  label,
  value,
  onChange,
  placeholder,
}: {
  label: string;
  value: number | null;
  onChange: (v: number | null) => void;
  placeholder?: string;
}) {
  const colors = useColors();
  return (
    <View style={[styles.field, { flex: 1 }]}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          { borderColor: colors.border, backgroundColor: "#fafafa" },
        ]}
      >
        <TextInput
          value={value === null || value === undefined ? "" : String(value)}
          onChangeText={(t) => onChange(parseNumber(t))}
          keyboardType="decimal-pad"
          placeholder={placeholder}
          placeholderTextColor="#9ca3af"
          style={[styles.input, { color: colors.foreground }]}
        />
      </View>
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
  topBarRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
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
  salesPill: {
    marginTop: 14,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  salesPillLabel: {
    color: "rgba(255,255,255,0.75)",
    fontFamily: "Inter_500Medium",
    fontSize: 12.5,
    letterSpacing: 0.4,
  },
  salesPillValue: {
    color: "#ffffff",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 20,
    letterSpacing: 0.3,
  },

  scrollContent: {
    paddingHorizontal: 18,
    paddingTop: 18,
    gap: 14,
  },

  emptyCard: {
    alignItems: "center",
    gap: 8,
    padding: 22,
    borderWidth: 1,
    borderRadius: 16,
  },
  emptyTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    marginTop: 8,
  },
  emptySub: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
  },

  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 14,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  cardHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  cardHeaderLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  cardIndex: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  cardIndexText: { fontFamily: "Inter_700Bold", fontSize: 11.5 },
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
  },

  fieldRow: { flexDirection: "row", gap: 10 },
  field: { gap: 8 },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12.5,
    letterSpacing: 0.2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 46,
  },
  input: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    paddingVertical: 0,
  },

  choiceRow: { flexDirection: "row", gap: 8, flexWrap: "wrap" },
  choiceChip: {
    minWidth: 44,
    paddingHorizontal: 12,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
  },
  choiceChipText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },

  fuelChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#fafafa",
  },
  fuelChipText: { fontFamily: "Inter_600SemiBold", fontSize: 13.5 },

  calcStrip: {
    flexDirection: "row",
    borderRadius: 12,
    borderWidth: 1,
    overflow: "hidden",
  },
  calcCell: { flex: 1, padding: 12 },
  calcDivider: { width: 1, backgroundColor: "rgba(0,166,81,0.25)" },
  calcLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  calcValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    marginTop: 4,
  },

  addBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    height: 50,
    borderRadius: 14,
    borderWidth: 1.5,
    borderStyle: "dashed",
    backgroundColor: "#ffffff",
  },
  addBtnText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },

  totalsCard: {
    backgroundColor: "#0c2818",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 4,
  },
  totalsRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  totalsLabel: {
    color: "rgba(255,255,255,0.75)",
    fontFamily: "Inter_500Medium",
    fontSize: 12.5,
    letterSpacing: 0.3,
  },
  totalsValue: {
    color: "#ffffff",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 16,
  },
  totalsDivider: {
    height: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    marginVertical: 10,
  },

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
