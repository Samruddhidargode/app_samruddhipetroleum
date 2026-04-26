import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Image, Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useSession } from "@/contexts/SessionContext";

export default function DashboardScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useSession();

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  const handleLogout = async () => {
    await logout();
    router.replace("/");
  };

  return (
    <View style={[styles.root, { backgroundColor: colors.background }]}>
      <View
        style={[
          styles.headerRow,
          { paddingTop: insets.top + 14 + webTopInset },
        ]}
      >
        <View style={styles.logoSlot}>
          <Image
            source={require("../assets/images/logo.png")}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        <Pressable
          onPress={handleLogout}
          hitSlop={12}
          style={styles.logoutBtn}
        >
          <Feather name="log-out" size={16} color={colors.mutedForeground} />
          <Text
            style={[styles.logoutText, { color: colors.mutedForeground }]}
          >
            Sign out
          </Text>
        </Pressable>
      </View>

      <View
        style={[
          styles.center,
          { paddingBottom: insets.bottom + webBottomInset },
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            { backgroundColor: colors.accent, borderColor: colors.primary },
          ]}
        >
          <Feather name="bar-chart-2" size={28} color={colors.primary} />
        </View>
        <Text style={[styles.title, { color: colors.foreground }]}>
          {user?.role === "ADMIN" ? "Admin Dashboard" : "Manager Dashboard"}
        </Text>
        <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
          Signed in as {user?.userId}
        </Text>
        <Text style={[styles.note, { color: colors.mutedForeground }]}>
          Analytics, approvals and reports will appear here.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 22,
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

  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: 999,
    borderWidth: 1.5,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    letterSpacing: 0.2,
  },
  subtitle: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    marginTop: 6,
  },
  note: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 14,
    textAlign: "center",
  },
});
