import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  Image,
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
import { useSession } from "@/contexts/SessionContext";
import { useShift } from "@/contexts/ShiftContext";

function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}
function formatToday(): string {
  const d = new Date();
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}/${d.getFullYear()}`;
}
function formatNow(): string {
  const d = new Date();
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

export default function StartShiftScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useSession();
  const { draft, startShift } = useShift();

  const [dateIn, setDateIn] = useState<string>(formatToday());
  const [timeIn, setTimeIn] = useState<string>(formatNow());
  const [shiftNumber, setShiftNumber] = useState<1 | 2 | 3>(1);
  const [qrScannerNo, setQrScannerNo] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);

  const dsmLabel = user?.userId ?? "DSM";

  const canSubmit = useMemo(() => {
    return (
      dateIn.trim().length > 0 &&
      timeIn.trim().length > 0 &&
      qrScannerNo.trim().length > 0
    );
  }, [dateIn, timeIn, qrScannerNo]);

  const handleStart = async () => {
    if (!canSubmit || submitting) return;
    setSubmitting(true);
    try {
      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }
      await startShift({
        dsmId: dsmLabel,
        dateIn,
        timeIn,
        shiftNumber,
        qrScannerNo: qrScannerNo.trim(),
      });
      router.replace("/nozzle-entry");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResume = () => {
    router.replace("/nozzle-entry");
  };

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <KeyboardAwareScrollView
        bottomOffset={24}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingTop: insets.top + 14 + webTopInset,
            paddingBottom: insets.bottom + 24 + webBottomInset,
          },
        ]}
      >
        <View style={styles.headerRow}>
          <View style={styles.logoSlot}>
            <Image
              source={require("../assets/images/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={{ flexDirection: "row", gap: 8 }}>
            <Pressable
              onPress={() => router.push("/shift-history")}
              hitSlop={12}
              style={styles.logoutBtn}
              testID="history-btn"
            >
              <Feather name="clock" size={16} color={colors.mutedForeground} />
              <Text
                style={[styles.logoutText, { color: colors.mutedForeground }]}
              >
                History
              </Text>
            </Pressable>

            <Pressable
              onPress={handleLogout}
              hitSlop={12}
              style={styles.logoutBtn}
              testID="logout-btn"
            >
              <Feather
                name="log-out"
                size={16}
                color={colors.mutedForeground}
              />
              <Text
                style={[styles.logoutText, { color: colors.mutedForeground }]}
              >
                Sign out
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.greetBlock}>
          <View
            style={[
              styles.dsmChip,
              { backgroundColor: colors.accent, borderColor: colors.primary },
            ]}
          >
            <Feather name="user" size={12} color={colors.primary} />
            <Text style={[styles.dsmChipText, { color: colors.primary }]}>
              {dsmLabel}
            </Text>
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>
            Start a new shift
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Confirm the shift details below to begin entry.
          </Text>
        </View>

        {draft ? (
          <Pressable
            onPress={handleResume}
            style={[
              styles.resumeCard,
              { borderColor: colors.primary, backgroundColor: colors.accent },
            ]}
            testID="resume-shift-btn"
          >
            <View style={{ flex: 1 }}>
              <Text
                style={[styles.resumeTitle, { color: colors.accentForeground }]}
              >
                Shift in progress
              </Text>
              <Text
                style={[
                  styles.resumeSubtitle,
                  { color: colors.mutedForeground },
                ]}
              >
                {draft.meta.shiftId} · Shift {draft.meta.shiftNumber} ·{" "}
                {draft.nozzles.length} entries
              </Text>
            </View>
            <Feather name="arrow-right" size={20} color={colors.primary} />
          </Pressable>
        ) : null}

        <View
          style={[
            styles.card,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <View style={styles.row}>
            <View style={[styles.field, { flex: 1 }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                Date In
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { borderColor: colors.border, backgroundColor: "#fafafa" },
                ]}
              >
                <Feather
                  name="calendar"
                  size={16}
                  color={colors.mutedForeground}
                />
                <TextInput
                  value={dateIn}
                  onChangeText={setDateIn}
                  placeholder="dd/mm/yyyy"
                  placeholderTextColor="#9ca3af"
                  style={[styles.input, { color: colors.foreground }]}
                  testID="date-in"
                />
              </View>
            </View>

            <View style={[styles.field, { width: 120 }]}>
              <Text style={[styles.label, { color: colors.foreground }]}>
                Time In
              </Text>
              <View
                style={[
                  styles.inputWrap,
                  { borderColor: colors.border, backgroundColor: "#fafafa" },
                ]}
              >
                <Feather
                  name="clock"
                  size={16}
                  color={colors.mutedForeground}
                />
                <TextInput
                  value={timeIn}
                  onChangeText={setTimeIn}
                  placeholder="hh:mm"
                  placeholderTextColor="#9ca3af"
                  style={[styles.input, { color: colors.foreground }]}
                  testID="time-in"
                />
              </View>
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Shift Number
            </Text>
            <View style={styles.shiftPicker}>
              {[1, 2, 3].map((n) => {
                const isActive = shiftNumber === n;
                return (
                  <Pressable
                    key={n}
                    onPress={() => {
                      if (Platform.OS !== "web") Haptics.selectionAsync();
                      setShiftNumber(n as 1 | 2 | 3);
                    }}
                    style={[
                      styles.shiftPill,
                      isActive && {
                        backgroundColor: colors.primary,
                        borderColor: colors.primary,
                      },
                    ]}
                    testID={`shift-${n}`}
                  >
                    <Text
                      style={[
                        styles.shiftPillText,
                        { color: isActive ? "#ffffff" : colors.foreground },
                      ]}
                    >
                      Shift {n}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              QR / Scanner Number
            </Text>
            <View
              style={[
                styles.inputWrap,
                { borderColor: colors.border, backgroundColor: "#fafafa" },
              ]}
            >
              <Feather
                name="maximize"
                size={16}
                color={colors.mutedForeground}
              />
              <TextInput
                value={qrScannerNo}
                onChangeText={setQrScannerNo}
                placeholder="Scanner reference"
                placeholderTextColor="#9ca3af"
                autoCapitalize="characters"
                style={[styles.input, { color: colors.foreground }]}
                testID="qr-scanner"
              />
            </View>
          </View>
        </View>

        <View style={styles.tipRow}>
          <Feather name="info" size={14} color={colors.mutedForeground} />
          <Text style={[styles.tipText, { color: colors.mutedForeground }]}>
            A draft shift is saved on this device until you submit.
          </Text>
        </View>

        <Pressable
          onPress={handleStart}
          disabled={!canSubmit || submitting}
          style={({ pressed }) => [
            styles.cta,
            {
              backgroundColor:
                canSubmit && !submitting ? colors.primary : "#cfd4d1",
              opacity: pressed && canSubmit ? 0.9 : 1,
            },
          ]}
          testID="start-shift-btn"
        >
          <Text style={styles.ctaText}>
            {submitting ? "Starting…" : "Start Shift"}
          </Text>
          {!submitting ? (
            <Feather name="arrow-right" size={18} color="#ffffff" />
          ) : null}
        </Pressable>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: { paddingHorizontal: 22, flexGrow: 1 },

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  logoSlot: { width: 110, height: 32 },
  logo: { width: "100%", height: "100%" },
  logoutBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: "#f3f4f6",
  },
  logoutText: { fontFamily: "Inter_500Medium", fontSize: 12.5 },

  greetBlock: { marginBottom: 22 },
  dsmChip: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "flex-start",
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 14,
  },
  dsmChipText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.6,
  },
  title: { fontFamily: "Inter_700Bold", fontSize: 24, letterSpacing: 0.2 },
  subtitle: { fontFamily: "Inter_400Regular", fontSize: 14, marginTop: 6 },

  resumeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1.5,
    marginBottom: 16,
  },
  resumeTitle: { fontFamily: "Inter_700Bold", fontSize: 14 },
  resumeSubtitle: { fontFamily: "Inter_500Medium", fontSize: 12, marginTop: 2 },

  card: {
    borderWidth: 1,
    borderRadius: 18,
    padding: 16,
    gap: 16,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 1,
  },
  row: { flexDirection: "row", gap: 12 },
  field: { gap: 8 },
  label: { fontFamily: "Inter_600SemiBold", fontSize: 13, letterSpacing: 0.2 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 50,
  },
  input: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    paddingVertical: 0,
  },

  shiftPicker: { flexDirection: "row", gap: 8 },
  shiftPill: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    backgroundColor: "#fafafa",
    alignItems: "center",
    justifyContent: "center",
  },
  shiftPillText: { fontFamily: "Inter_600SemiBold", fontSize: 14 },

  tipRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 16,
    marginBottom: 20,
  },
  tipText: { fontFamily: "Inter_400Regular", fontSize: 12.5, flex: 1 },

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
});
