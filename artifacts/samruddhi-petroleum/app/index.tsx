import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useEffect, useRef, useState } from "react";
import {
  Animated,
  Image,
  ImageBackground,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import type { Role } from "@/contexts/SessionContext";

type RoleOption = {
  id: Role;
  title: string;
  subtitle: string;
  icon: keyof typeof Feather.glyphMap;
};

const ROLES: RoleOption[] = [
  {
    id: "DSM",
    title: "DSM",
    subtitle: "Dealer Sales Man — start a shift",
    icon: "user",
  },
  {
    id: "MANAGER",
    title: "Manager",
    subtitle: "Review shifts & approvals",
    icon: "clipboard",
  },
  {
    id: "ADMIN",
    title: "Admin",
    subtitle: "Analytics & system control",
    icon: "shield",
  },
];

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [selected, setSelected] = useState<Role | null>(null);

  const fade = useRef(new Animated.Value(0)).current;
  const slide = useRef(new Animated.Value(24)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 700,
        useNativeDriver: true,
      }),
      Animated.timing(slide, {
        toValue: 0,
        duration: 700,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, slide]);

  const handleSelect = (role: Role) => {
    if (Platform.OS !== "web") {
      Haptics.selectionAsync();
    }
    setSelected(role);
  };

  const handleContinue = () => {
    if (!selected) return;
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    }
    router.push({ pathname: "/login", params: { role: selected } });
  };

  const webTopInset = Platform.OS === "web" ? 67 : 0;
  const webBottomInset = Platform.OS === "web" ? 34 : 0;

  return (
    <View style={styles.root}>
      <ImageBackground
        source={require("../assets/images/bg.jpg")}
        style={styles.bg}
        resizeMode="cover"
      >
        <LinearGradient
          colors={[
            "rgba(0,0,0,0.15)",
            "rgba(0,0,0,0.35)",
            "rgba(10,30,18,0.85)",
            "rgba(6,20,12,0.96)",
          ]}
          locations={[0, 0.35, 0.7, 1]}
          style={StyleSheet.absoluteFill}
        />

        <View
          style={[
            styles.headerWrap,
            { paddingTop: insets.top + 18 + webTopInset },
          ]}
        >
          <View style={styles.logoBadge}>
            <Image
              source={require("../assets/images/logo.png")}
              style={styles.headerLogo}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.headerTitle}>Samruddhi Petroleum</Text>
          <Text style={styles.headerSubtitle}>
            Authorised Jio-bp Retail Outlet
          </Text>
        </View>

        <Animated.View
          style={[
            styles.sheet,
            {
              paddingBottom: insets.bottom + 20 + webBottomInset,
              opacity: fade,
              transform: [{ translateY: slide }],
            },
          ]}
        >
          <View style={styles.handle} />

          <Text style={styles.sheetTitle}>Welcome back</Text>
          <Text style={styles.sheetSubtitle}>
            Choose your role to continue
          </Text>

          <View style={styles.rolesWrap}>
            {ROLES.map((role) => {
              const isActive = selected === role.id;
              return (
                <Pressable
                  key={role.id}
                  onPress={() => handleSelect(role.id)}
                  style={({ pressed }) => [
                    styles.roleCard,
                    isActive && styles.roleCardActive,
                    pressed && { opacity: 0.92, transform: [{ scale: 0.99 }] },
                  ]}
                  testID={`role-${role.id}`}
                >
                  <View
                    style={[
                      styles.roleIconWrap,
                      isActive && styles.roleIconWrapActive,
                    ]}
                  >
                    <Feather
                      name={role.icon}
                      size={20}
                      color={isActive ? "#ffffff" : colors.primary}
                    />
                  </View>

                  <View style={styles.roleTextWrap}>
                    <Text style={styles.roleTitle}>{role.title}</Text>
                    <Text style={styles.roleSubtitle}>{role.subtitle}</Text>
                  </View>

                  <View
                    style={[
                      styles.radio,
                      isActive && {
                        borderColor: colors.primary,
                        backgroundColor: colors.primary,
                      },
                    ]}
                  >
                    {isActive ? (
                      <Feather name="check" size={14} color="#ffffff" />
                    ) : null}
                  </View>
                </Pressable>
              );
            })}
          </View>

          <Pressable
            onPress={handleContinue}
            disabled={!selected}
            style={({ pressed }) => [
              styles.cta,
              {
                backgroundColor: selected ? colors.primary : "#cfd4d1",
                opacity: pressed && selected ? 0.9 : 1,
              },
            ]}
            testID="continue-btn"
          >
            <Text style={styles.ctaText}>
              {selected ? `Continue as ${selected}` : "Select a role"}
            </Text>
            <Feather name="arrow-right" size={18} color="#ffffff" />
          </Pressable>

          <Text style={styles.footerNote}>
            By continuing you agree to follow station SOPs and shift policy.
          </Text>
        </Animated.View>
      </ImageBackground>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000" },
  bg: { flex: 1, justifyContent: "space-between" },

  headerWrap: {
    paddingHorizontal: 24,
    alignItems: "flex-start",
  },
  logoBadge: {
    backgroundColor: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 16,
    shadowColor: "#000",
    shadowOpacity: 0.15,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
    marginBottom: 14,
  },
  headerLogo: { width: 110, height: 36 },
  headerTitle: {
    color: "#ffffff",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 26,
    letterSpacing: 0.2,
  },
  headerSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginTop: 4,
  },

  sheet: {
    backgroundColor: "#ffffff",
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 14,
  },
  handle: {
    alignSelf: "center",
    width: 42,
    height: 5,
    borderRadius: 999,
    backgroundColor: "#e5e7eb",
    marginBottom: 14,
  },
  sheetTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    color: "#0a0a0a",
  },
  sheetSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    color: "#6b7280",
    marginTop: 4,
    marginBottom: 18,
  },

  rolesWrap: { gap: 10 },
  roleCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#f7f9f8",
    borderWidth: 1.5,
    borderColor: "transparent",
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    gap: 14,
  },
  roleCardActive: {
    backgroundColor: "#E8F7EF",
    borderColor: "#00A651",
  },
  roleIconWrap: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#e5e7eb",
  },
  roleIconWrapActive: {
    backgroundColor: "#00A651",
    borderColor: "#00A651",
  },
  roleTextWrap: { flex: 1 },
  roleTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 15,
    color: "#0a0a0a",
    letterSpacing: 0.2,
  },
  roleSubtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 12.5,
    color: "#6b7280",
    marginTop: 2,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 999,
    borderWidth: 1.5,
    borderColor: "#cbd5e1",
    alignItems: "center",
    justifyContent: "center",
  },

  cta: {
    marginTop: 22,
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
  footerNote: {
    marginTop: 14,
    textAlign: "center",
    color: "#9ca3af",
    fontFamily: "Inter_400Regular",
    fontSize: 11.5,
  },
});
