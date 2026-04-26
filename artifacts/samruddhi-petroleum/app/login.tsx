import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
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
import { useSession, type Role } from "@/contexts/SessionContext";

const ROLE_LABELS: Record<Role, { title: string; idLabel: string; idHint: string }> = {
  DSM: { title: "DSM Login", idLabel: "DSM ID", idHint: "e.g. DSM-001" },
  MANAGER: {
    title: "Manager Login",
    idLabel: "Manager ID",
    idHint: "e.g. MGR-001",
  },
  ADMIN: { title: "Admin Login", idLabel: "Admin ID", idHint: "e.g. ADM-001" },
};

export default function LoginScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ role?: string }>();
  const { login } = useSession();

  const role: Role = useMemo(() => {
    const r = (params.role as Role | undefined) ?? "DSM";
    return r === "MANAGER" || r === "ADMIN" || r === "DSM" ? r : "DSM";
  }, [params.role]);

  const [userId, setUserId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const labels = ROLE_LABELS[role];

  const canSubmit = userId.trim().length > 0 && password.trim().length >= 4;

  const handleBack = () => {
    router.back();
  };

  const handleLogin = async () => {
    if (!canSubmit || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      if (Platform.OS !== "web") {
        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      }
      await new Promise((r) => setTimeout(r, 450));
      await login(role, userId.trim().toUpperCase());

      if (role === "DSM") {
        router.replace("/start-shift");
      } else if (role === "ADMIN") {
        router.replace("/admin-home");
      } else {
        router.replace("/dashboard");
      }
    } catch {
      setError("Could not sign in. Please try again.");
    } finally {
      setSubmitting(false);
    }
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
          <Pressable
            onPress={handleBack}
            hitSlop={12}
            style={styles.backBtn}
            testID="back-btn"
          >
            <Feather name="arrow-left" size={22} color={colors.foreground} />
          </Pressable>

          <View style={styles.logoSlot}>
            <Image
              source={require("../assets/images/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <View style={{ width: 36 }} />
        </View>

        <View style={styles.titleBlock}>
          <View
            style={[
              styles.roleChip,
              { backgroundColor: colors.accent, borderColor: colors.primary },
            ]}
          >
            <Feather
              name={
                role === "DSM"
                  ? "user"
                  : role === "MANAGER"
                    ? "clipboard"
                    : "shield"
              }
              size={12}
              color={colors.primary}
            />
            <Text style={[styles.roleChipText, { color: colors.primary }]}>
              {role}
            </Text>
          </View>
          <Text style={[styles.title, { color: colors.foreground }]}>
            {labels.title}
          </Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            Sign in to continue your shift workflow.
          </Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              {labels.idLabel}
            </Text>
            <View
              style={[
                styles.inputWrap,
                { borderColor: colors.border, backgroundColor: "#fafafa" },
              ]}
            >
              <Feather name="user" size={16} color={colors.mutedForeground} />
              <TextInput
                value={userId}
                onChangeText={setUserId}
                placeholder={labels.idHint}
                placeholderTextColor="#9ca3af"
                autoCapitalize="characters"
                autoCorrect={false}
                style={[styles.input, { color: colors.foreground }]}
                testID="userid-input"
              />
            </View>
          </View>

          <View style={styles.field}>
            <Text style={[styles.label, { color: colors.foreground }]}>
              Password
            </Text>
            <View
              style={[
                styles.inputWrap,
                { borderColor: colors.border, backgroundColor: "#fafafa" },
              ]}
            >
              <Feather name="lock" size={16} color={colors.mutedForeground} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor="#9ca3af"
                secureTextEntry={!showPassword}
                style={[styles.input, { color: colors.foreground }]}
                testID="password-input"
              />
              <Pressable onPress={() => setShowPassword((v) => !v)} hitSlop={8}>
                <Feather
                  name={showPassword ? "eye-off" : "eye"}
                  size={16}
                  color={colors.mutedForeground}
                />
              </Pressable>
            </View>
          </View>

          {error ? (
            <View
              style={[
                styles.errorBox,
                { borderColor: colors.destructive, backgroundColor: "#fef2f2" },
              ]}
            >
              <Feather
                name="alert-circle"
                size={14}
                color={colors.destructive}
              />
              <Text style={[styles.errorText, { color: colors.destructive }]}>
                {error}
              </Text>
            </View>
          ) : null}

          <Pressable
            onPress={handleLogin}
            disabled={!canSubmit || submitting}
            style={({ pressed }) => [
              styles.cta,
              {
                backgroundColor:
                  canSubmit && !submitting ? colors.primary : "#cfd4d1",
                opacity: pressed && canSubmit ? 0.9 : 1,
              },
            ]}
            testID="login-btn"
          >
            {submitting ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Text style={styles.ctaText}>Sign in</Text>
                <Feather name="arrow-right" size={18} color="#ffffff" />
              </>
            )}
          </Pressable>

          <Pressable hitSlop={8} style={styles.changePwdRow}>
            <Text
              style={[styles.changePwdText, { color: colors.mutedForeground }]}
            >
              Forgot or change password?
            </Text>
          </Pressable>
        </View>
      </KeyboardAwareScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  scrollContent: {
    paddingHorizontal: 22,
    flexGrow: 1,
  },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 24,
  },
  backBtn: {
    width: 36,
    height: 36,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3f4f6",
  },
  logoSlot: { width: 110, height: 32, alignItems: "center" },
  logo: { width: "100%", height: "100%" },

  titleBlock: { marginBottom: 26 },
  roleChip: {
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
  roleChipText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.6,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 6,
  },

  form: { gap: 16 },
  field: { gap: 8 },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    letterSpacing: 0.2,
  },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    height: 52,
  },
  input: {
    flex: 1,
    fontFamily: "Inter_500Medium",
    fontSize: 15,
    paddingVertical: 0,
  },

  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 12,
    borderWidth: 1,
  },
  errorText: { fontFamily: "Inter_500Medium", fontSize: 13, flex: 1 },

  cta: {
    marginTop: 4,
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
  changePwdRow: { alignSelf: "center", marginTop: 8 },
  changePwdText: { fontFamily: "Inter_500Medium", fontSize: 13 },
});
