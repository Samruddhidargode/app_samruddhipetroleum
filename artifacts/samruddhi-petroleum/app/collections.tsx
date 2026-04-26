import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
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
  computeCreditTotal,
  computeRunningSales,
  computeTotalCollections,
  useShift,
  type CreditEntry,
} from "@/contexts/ShiftContext";
import { formatINR, parseNumber } from "@/utils/format";

export default function CollectionsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const {
    draft,
    updateCollections,
    addCredit,
    updateCredit,
    removeCredit,
  } = useShift();

  const totalSales = useMemo(
    () => (draft ? computeRunningSales(draft.nozzles) : 0),
    [draft],
  );
  const totalCollections = useMemo(
    () => (draft ? computeTotalCollections(draft.collections) : 0),
    [draft],
  );
  const creditTotal = useMemo(
    () => (draft ? computeCreditTotal(draft.collections.creditEntries) : 0),
    [draft],
  );

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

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
        <Pressable
          onPress={() => router.replace("/start-shift")}
          style={[styles.smallCta, { backgroundColor: colors.primary }]}
        >
          <Text style={styles.smallCtaText}>Go to Start Shift</Text>
        </Pressable>
      </View>
    );
  }

  const handleAddCredit = () => {
    if (Platform.OS !== "web") Haptics.selectionAsync();
    addCredit();
  };

  const handleNext = () => {
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
    router.push("/reconcile");
  };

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
            <Text style={styles.topBarLabel}>Section B · Collections</Text>
            <Text style={styles.topBarTitle}>
              Shift {draft.meta.shiftNumber} · {draft.meta.dsmId}
            </Text>
          </View>
        </View>

        <View style={styles.salesRow}>
          <View style={styles.salesPill}>
            <Text style={styles.salesPillLabel}>Sales [A]</Text>
            <Text style={styles.salesPillValue}>{formatINR(totalSales)}</Text>
          </View>
          <View style={styles.salesPill}>
            <Text style={styles.salesPillLabel}>Collected [B]</Text>
            <Text style={styles.salesPillValue}>
              {formatINR(totalCollections)}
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
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Direct Collections
        </Text>

        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <CollectField
            label="Cash"
            iconName="dollar-sign"
            value={draft.collections.cash}
            onChange={(v) => updateCollections({ cash: v })}
          />
          <CollectField
            label="UPI / QR"
            iconName="smartphone"
            value={draft.collections.upi}
            onChange={(v) => updateCollections({ upi: v })}
          />
          <CollectField
            label="Card (POS)"
            iconName="credit-card"
            value={draft.collections.card}
            onChange={(v) => updateCollections({ card: v })}
          />
        </View>

        <View style={styles.creditHeaderRow}>
          <Text
            style={[styles.sectionLabel, { color: colors.mutedForeground }]}
          >
            Credit Sales
          </Text>
          <Text
            style={[styles.creditTotalText, { color: colors.foreground }]}
          >
            {formatINR(creditTotal)}
          </Text>
        </View>

        {draft.collections.creditEntries.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              { borderColor: colors.border, backgroundColor: "#fafafa" },
            ]}
          >
            <Feather
              name="user-plus"
              size={20}
              color={colors.mutedForeground}
            />
            <Text style={[styles.emptyTitle, { color: colors.foreground }]}>
              No credit entries
            </Text>
            <Text style={[styles.emptySub, { color: colors.mutedForeground }]}>
              Add a customer with the amount on credit.
            </Text>
          </View>
        ) : (
          draft.collections.creditEntries.map((entry, idx) => (
            <CreditCard
              key={entry.id}
              index={idx + 1}
              entry={entry}
              onChange={(patch) => updateCredit(entry.id, patch)}
              onRemove={() => removeCredit(entry.id)}
            />
          ))
        )}

        <Pressable
          onPress={handleAddCredit}
          style={({ pressed }) => [
            styles.addBtn,
            { borderColor: colors.primary, opacity: pressed ? 0.85 : 1 },
          ]}
        >
          <Feather name="plus-circle" size={18} color={colors.primary} />
          <Text style={[styles.addBtnText, { color: colors.primary }]}>
            Add Credit Entry
          </Text>
        </Pressable>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Notes
        </Text>
        <View
          style={[
            styles.notesWrap,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <TextInput
            value={draft.collections.notes}
            onChangeText={(t) => updateCollections({ notes: t })}
            placeholder="Anything noteworthy from this shift…"
            placeholderTextColor="#9ca3af"
            multiline
            style={[styles.notesInput, { color: colors.foreground }]}
          />
        </View>

        <View style={styles.totalsCard}>
          <View style={styles.totalsRow}>
            <Text style={styles.totalsLabel}>Total Collections [B]</Text>
            <Text style={styles.totalsValue}>
              {formatINR(totalCollections)}
            </Text>
          </View>
        </View>

        <Pressable
          onPress={handleNext}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Text style={styles.ctaText}>Review & Reconcile</Text>
          <Feather name="arrow-right" size={18} color="#ffffff" />
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

function CollectField({
  label,
  iconName,
  value,
  onChange,
}: {
  label: string;
  iconName: keyof typeof Feather.glyphMap;
  value: number | null;
  onChange: (v: number | null) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.collectRow}>
      <View
        style={[
          styles.collectIcon,
          { backgroundColor: colors.accent, borderColor: colors.primary },
        ]}
      >
        <Feather name={iconName} size={16} color={colors.primary} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.collectLabel, { color: colors.foreground }]}>
          {label}
        </Text>
      </View>
      <View
        style={[
          styles.collectInputWrap,
          { borderColor: colors.border, backgroundColor: "#fafafa" },
        ]}
      >
        <Text
          style={[styles.currencyPrefix, { color: colors.mutedForeground }]}
        >
          ₹
        </Text>
        <TextInput
          value={value === null || value === undefined ? "" : String(value)}
          onChangeText={(t) => onChange(parseNumber(t))}
          keyboardType="decimal-pad"
          placeholder="0"
          placeholderTextColor="#9ca3af"
          style={[styles.collectInput, { color: colors.foreground }]}
        />
      </View>
    </View>
  );
}

function CreditCard({
  index,
  entry,
  onChange,
  onRemove,
}: {
  index: number;
  entry: CreditEntry;
  onChange: (patch: Partial<CreditEntry>) => void;
  onRemove: () => void;
}) {
  const colors = useColors();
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
            Credit Customer
          </Text>
        </View>
        <Pressable onPress={onRemove} hitSlop={10} style={styles.removeBtn}>
          <Feather name="trash-2" size={16} color={colors.destructive} />
        </Pressable>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.foreground }]}>
          Customer
        </Text>
        <View
          style={[
            styles.inputWrap,
            { borderColor: colors.border, backgroundColor: "#fafafa" },
          ]}
        >
          <Feather name="user" size={14} color={colors.mutedForeground} />
          <TextInput
            value={entry.customer}
            onChangeText={(t) => onChange({ customer: t })}
            placeholder="Name or vehicle no."
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: colors.foreground }]}
          />
        </View>
      </View>

      <View style={styles.field}>
        <Text style={[styles.label, { color: colors.foreground }]}>
          Amount (₹)
        </Text>
        <View
          style={[
            styles.inputWrap,
            { borderColor: colors.border, backgroundColor: "#fafafa" },
          ]}
        >
          <Text
            style={[styles.currencyPrefix, { color: colors.mutedForeground }]}
          >
            ₹
          </Text>
          <TextInput
            value={
              entry.amount === null || entry.amount === undefined
                ? ""
                : String(entry.amount)
            }
            onChangeText={(t) => onChange({ amount: parseNumber(t) })}
            keyboardType="decimal-pad"
            placeholder="0.00"
            placeholderTextColor="#9ca3af"
            style={[styles.input, { color: colors.foreground }]}
          />
        </View>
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
  salesRow: { flexDirection: "row", gap: 10, marginTop: 14 },
  salesPill: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  salesPillLabel: {
    color: "rgba(255,255,255,0.75)",
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  salesPillValue: {
    color: "#ffffff",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 17,
    marginTop: 4,
  },

  scrollContent: { paddingHorizontal: 18, paddingTop: 18, gap: 12 },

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
    gap: 12,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },

  collectRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  collectIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  collectLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  collectInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    minWidth: 120,
  },
  currencyPrefix: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    marginRight: 4,
  },
  collectInput: {
    flex: 1,
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    textAlign: "right",
    paddingVertical: 0,
  },

  creditHeaderRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    marginTop: 6,
  },
  creditTotalText: { fontFamily: "Inter_700Bold", fontSize: 14 },

  emptyCard: {
    alignItems: "center",
    gap: 6,
    padding: 18,
    borderWidth: 1,
    borderRadius: 16,
  },
  emptyTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    marginTop: 6,
  },
  emptySub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12.5,
    textAlign: "center",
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
  cardTitle: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  removeBtn: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: "#fef2f2",
    alignItems: "center",
    justifyContent: "center",
  },

  field: { gap: 8 },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12.5,
    letterSpacing: 0.2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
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

  totalsCard: {
    backgroundColor: "#0c2818",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginTop: 8,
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
    fontSize: 18,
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
