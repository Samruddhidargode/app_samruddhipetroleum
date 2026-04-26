import { Feather } from "@expo/vector-icons";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useShift } from "@/contexts/ShiftContext";
import { formatINR, formatDateTime } from "@/utils/format";

export default function ShiftSubmittedScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ id?: string }>();
  const { history } = useShift();

  const snap = useMemo(() => {
    if (!params.id) return history[0] ?? null;
    return history.find((h) => h.meta.shiftId === params.id) ?? history[0] ?? null;
  }, [history, params.id]);

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.center,
          {
            paddingTop: insets.top + 24 + webTopInset,
            paddingBottom: insets.bottom + 28 + webBottomInset,
          },
        ]}
      >
        <View style={styles.logoSlot}>
          <Image
            source={require("../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <View
          style={[
            styles.successCircle,
            { backgroundColor: colors.accent, borderColor: colors.primary },
          ]}
        >
          <Feather name="check" size={36} color={colors.primary} />
        </View>

        <Text style={[styles.title, { color: colors.foreground }]}>
          Shift submitted
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Your shift has been recorded successfully.
        </Text>

        {snap ? (
          <View
            style={[
              styles.card,
              { borderColor: colors.border, backgroundColor: "#ffffff" },
            ]}
          >
            <Row label="Shift ID" value={snap.meta.shiftId} mono />
            <Row label="DSM" value={snap.meta.dsmId} />
            <Row label="Shift" value={`Shift ${snap.meta.shiftNumber}`} />
            <Row label="Submitted" value={formatDateTime(snap.submittedAt)} />
            <View style={styles.divider} />
            <Row label="Sales [A]" value={formatINR(snap.totalSales)} strong />
            <Row
              label="Collections [B]"
              value={formatINR(snap.totalCollections)}
              strong
            />
            <Row
              label={
                snap.difference > 0.005
                  ? "Shortfall"
                  : snap.difference < -0.005
                    ? "Excess"
                    : "Balanced"
              }
              value={formatINR(Math.abs(snap.difference))}
              strong
            />
          </View>
        ) : null}

        <View style={{ height: 16 }} />

        <Pressable
          onPress={() => router.replace("/start-shift")}
          style={[styles.cta, { backgroundColor: colors.primary }]}
        >
          <Feather name="plus" size={18} color="#ffffff" />
          <Text style={styles.ctaText}>Start Another Shift</Text>
        </Pressable>

        <Pressable
          onPress={() => router.replace("/shift-history")}
          style={[
            styles.secondaryCta,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <Feather name="list" size={16} color={colors.foreground} />
          <Text style={[styles.secondaryCtaText, { color: colors.foreground }]}>
            View Past Shifts
          </Text>
        </Pressable>
      </View>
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
      <Text style={[styles.rowLabel, { color: colors.mutedForeground }]}>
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

const styles = StyleSheet.create({
  root: { flex: 1 },
  center: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: "center",
  },
  logoSlot: { width: 130, height: 38, marginBottom: 24 },
  logo: { width: "100%", height: "100%" },

  successCircle: {
    width: 84,
    height: 84,
    borderRadius: 999,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },

  title: {
    fontFamily: "Inter_800ExtraBold",
    fontSize: 24,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 6,
    textAlign: "center",
  },

  card: {
    width: "100%",
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    marginTop: 22,
    gap: 6,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
    gap: 12,
  },
  rowLabel: { fontFamily: "Inter_500Medium", fontSize: 13 },
  rowValue: { fontFamily: "Inter_700Bold", fontSize: 14, textAlign: "right" },
  divider: { height: 1, backgroundColor: "#eef0ee", marginVertical: 8 },

  cta: {
    width: "100%",
    height: 52,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  ctaText: { color: "#ffffff", fontFamily: "Inter_700Bold", fontSize: 15 },

  secondaryCta: {
    width: "100%",
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 10,
  },
  secondaryCtaText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
});
