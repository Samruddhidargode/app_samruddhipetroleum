import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useEffect, useState } from "react";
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

import AdminTopBar from "@/components/AdminTopBar";
import { useColors } from "@/hooks/useColors";
import { useAdmin } from "@/contexts/AdminContext";
import { formatDateTime, parseNumber } from "@/utils/format";

export default function AdminSettingsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { fuelRates, stationInfo, updateRates, updateStation } = useAdmin();

  const [ms, setMs] = useState(String(fuelRates.MS));
  const [hsd, setHsd] = useState(String(fuelRates.HSD));

  const [stationName, setStationName] = useState(stationInfo.name);
  const [stationCode, setStationCode] = useState(stationInfo.code);
  const [stationAddress, setStationAddress] = useState(stationInfo.address);
  const [stationContact, setStationContact] = useState(stationInfo.contact);

  const [savedAt, setSavedAt] = useState<number | null>(null);

  useEffect(() => {
    setMs(String(fuelRates.MS));
    setHsd(String(fuelRates.HSD));
  }, [fuelRates.MS, fuelRates.HSD]);

  useEffect(() => {
    setStationName(stationInfo.name);
    setStationCode(stationInfo.code);
    setStationAddress(stationInfo.address);
    setStationContact(stationInfo.contact);
  }, [stationInfo]);

  const handleSave = () => {
    const msNum = parseNumber(ms);
    const hsdNum = parseNumber(hsd);
    updateRates({
      ...(msNum !== null ? { MS: msNum } : {}),
      ...(hsdNum !== null ? { HSD: hsdNum } : {}),
    });
    updateStation({
      name: stationName.trim() || stationInfo.name,
      code: stationCode.trim().toUpperCase() || stationInfo.code,
      address: stationAddress.trim(),
      contact: stationContact.trim(),
    });
    setSavedAt(Date.now());
    if (Platform.OS !== "web") {
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    }
  };

  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <AdminTopBar label="Admin" title="Settings" />

      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Fuel Rates (₹/L)
        </Text>
        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <RateRow
            label="MS (Petrol)"
            color="#1e88e5"
            value={ms}
            onChange={setMs}
          />
          <RateRow
            label="HSD (Diesel)"
            color={colors.primary}
            value={hsd}
            onChange={setHsd}
          />
          <Text style={[styles.metaText, { color: colors.mutedForeground }]}>
            Last updated · {formatDateTime(fuelRates.updatedAt)}
          </Text>
        </View>

        <Text style={[styles.sectionLabel, { color: colors.mutedForeground }]}>
          Station Info
        </Text>
        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <Field
            label="Station Name"
            value={stationName}
            onChange={setStationName}
          />
          <Field
            label="Station Code"
            value={stationCode}
            onChange={setStationCode}
            autoCap
          />
          <Field
            label="Address"
            value={stationAddress}
            onChange={setStationAddress}
            multiline
          />
          <Field
            label="Contact"
            value={stationContact}
            onChange={setStationContact}
          />
        </View>

        {savedAt ? (
          <View
            style={[
              styles.savedBanner,
              { backgroundColor: colors.accent, borderColor: colors.primary },
            ]}
          >
            <Feather name="check-circle" size={14} color={colors.primary} />
            <Text style={[styles.savedText, { color: colors.primary }]}>
              Saved {formatDateTime(savedAt)}
            </Text>
          </View>
        ) : null}

        <Pressable
          onPress={handleSave}
          style={({ pressed }) => [
            styles.cta,
            { backgroundColor: colors.primary, opacity: pressed ? 0.9 : 1 },
          ]}
        >
          <Feather name="save" size={18} color="#ffffff" />
          <Text style={styles.ctaText}>Save Changes</Text>
        </Pressable>

        <Pressable
          onPress={() => router.back()}
          style={[
            styles.secondaryCta,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <Text style={[styles.secondaryCtaText, { color: colors.foreground }]}>
            Cancel
          </Text>
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

function Field({
  label,
  value,
  onChange,
  autoCap,
  multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  autoCap?: boolean;
  multiline?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={{ gap: 6, paddingVertical: 4 }}>
      <Text style={[styles.label, { color: colors.foreground }]}>{label}</Text>
      <View
        style={[
          styles.inputWrap,
          {
            borderColor: colors.border,
            backgroundColor: "#fafafa",
            minHeight: multiline ? 70 : 46,
          },
        ]}
      >
        <TextInput
          value={value}
          onChangeText={onChange}
          autoCapitalize={autoCap ? "characters" : "none"}
          multiline={multiline}
          style={[
            styles.input,
            multiline && { minHeight: 50, textAlignVertical: "top" },
            { color: colors.foreground },
          ]}
        />
      </View>
    </View>
  );
}

function RateRow({
  label,
  color,
  value,
  onChange,
}: {
  label: string;
  color: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const colors = useColors();
  return (
    <View style={styles.rateRow}>
      <View style={[styles.rateDot, { backgroundColor: color }]} />
      <Text style={[styles.rateLabel, { color: colors.foreground }]}>
        {label}
      </Text>
      <View
        style={[
          styles.rateInputWrap,
          { borderColor: colors.border, backgroundColor: "#fafafa" },
        ]}
      >
        <Text style={[styles.currencyPrefix, { color: colors.mutedForeground }]}>
          ₹
        </Text>
        <TextInput
          value={value}
          onChangeText={onChange}
          keyboardType="decimal-pad"
          style={[styles.rateInput, { color: colors.foreground }]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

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
    gap: 6,
  },

  rateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingVertical: 6,
  },
  rateDot: { width: 10, height: 10, borderRadius: 999 },
  rateLabel: { flex: 1, fontFamily: "Inter_700Bold", fontSize: 14 },
  rateInputWrap: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 10,
    height: 42,
    width: 140,
  },
  currencyPrefix: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    marginRight: 4,
  },
  rateInput: {
    flex: 1,
    fontFamily: "Inter_700Bold",
    fontSize: 15,
    textAlign: "right",
    paddingVertical: 0,
  },
  metaText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11.5,
    marginTop: 6,
  },

  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12.5,
    letterSpacing: 0.2,
  },
  inputWrap: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 8,
    flexDirection: "row",
    alignItems: "center",
  },
  input: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 14.5,
    paddingVertical: 0,
  },

  savedBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  savedText: { fontFamily: "Inter_600SemiBold", fontSize: 13 },

  cta: {
    height: 54,
    borderRadius: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  ctaText: {
    color: "#ffffff",
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    letterSpacing: 0.3,
  },

  secondaryCta: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  secondaryCtaText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
});
