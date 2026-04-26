import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React, { useMemo } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useAdmin } from "@/contexts/AdminContext";
import { useSession } from "@/contexts/SessionContext";
import { useShift } from "@/contexts/ShiftContext";
import { formatINR } from "@/utils/format";

function isToday(ts: number): boolean {
  const d = new Date(ts);
  const t = new Date();
  return (
    d.getDate() === t.getDate() &&
    d.getMonth() === t.getMonth() &&
    d.getFullYear() === t.getFullYear()
  );
}

export default function AdminHomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, logout } = useSession();
  const { history } = useShift();
  const { dsms, stationInfo } = useAdmin();

  const stats = useMemo(() => {
    const today = history.filter((s) => isToday(s.submittedAt));
    const todaySales = today.reduce((sum, s) => sum + s.totalSales, 0);
    const pending = history.filter((s) => s.status === "pending").length;
    const totalSales = history.reduce((sum, s) => sum + s.totalSales, 0);
    return {
      todaySales,
      todayShifts: today.length,
      pending,
      totalShifts: history.length,
      totalSales,
      activeDsms: dsms.filter((d) => d.active).length,
    };
  }, [history, dsms]);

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
          styles.hero,
          { paddingTop: insets.top + 18 + webTopInset, backgroundColor: "#0c2818" },
        ]}
      >
        <View style={styles.heroTop}>
          <View style={styles.logoSlot}>
            <Image
              source={require("../assets/images/logo.png")}
              style={styles.logo}
              resizeMode="contain"
            />
          </View>

          <Pressable onPress={handleLogout} hitSlop={12} style={styles.iconBtn}>
            <Feather name="log-out" size={18} color="#ffffff" />
          </Pressable>
        </View>

        <Text style={styles.heroLabel}>Welcome back</Text>
        <Text style={styles.heroTitle}>
          {user?.userId ?? "ADMIN"} · {stationInfo.code}
        </Text>
        <Text style={styles.heroSub}>{stationInfo.name}</Text>

        <View style={styles.statRow}>
          <View style={styles.bigStat}>
            <Text style={styles.bigStatLabel}>Today's Sales</Text>
            <Text style={styles.bigStatValue}>
              {formatINR(stats.todaySales)}
            </Text>
            <Text style={styles.bigStatHint}>
              {stats.todayShifts} shift{stats.todayShifts === 1 ? "" : "s"} today
            </Text>
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: insets.bottom + 28 + webBottomInset },
        ]}
      >
        <View style={styles.miniStats}>
          <MiniStat
            iconName="clock"
            label="Pending"
            value={String(stats.pending)}
            tint="#d97706"
            bg="#fffbeb"
          />
          <MiniStat
            iconName="check-circle"
            label="Total Shifts"
            value={String(stats.totalShifts)}
            tint={colors.primary}
            bg={colors.accent}
          />
          <MiniStat
            iconName="users"
            label="Active DSMs"
            value={String(stats.activeDsms)}
            tint="#1e88e5"
            bg="#e7f1fb"
          />
        </View>

        <Text
          style={[styles.sectionLabel, { color: colors.mutedForeground }]}
        >
          Manage
        </Text>

        <View style={styles.grid}>
          <NavCard
            iconName="list"
            title="All Shifts"
            subtitle="Review submissions"
            badge={stats.pending > 0 ? String(stats.pending) : undefined}
            onPress={() => router.push("/admin-shifts")}
          />
          <NavCard
            iconName="bar-chart-2"
            title="Analytics"
            subtitle="Sales & trends"
            onPress={() => router.push("/admin-analytics")}
          />
          <NavCard
            iconName="users"
            title="DSM Staff"
            subtitle={`${dsms.length} on roster`}
            onPress={() => router.push("/admin-dsms")}
          />
          <NavCard
            iconName="settings"
            title="Settings"
            subtitle="Rates & station"
            onPress={() => router.push("/admin-settings")}
          />
        </View>

        <View
          style={[
            styles.lifetimeCard,
            { borderColor: colors.border, backgroundColor: "#ffffff" },
          ]}
        >
          <Feather name="trending-up" size={18} color={colors.primary} />
          <View style={{ flex: 1 }}>
            <Text
              style={[styles.lifetimeLabel, { color: colors.mutedForeground }]}
            >
              Lifetime sales
            </Text>
            <Text style={[styles.lifetimeValue, { color: colors.foreground }]}>
              {formatINR(stats.totalSales)}
            </Text>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

function MiniStat({
  iconName,
  label,
  value,
  tint,
  bg,
}: {
  iconName: keyof typeof Feather.glyphMap;
  label: string;
  value: string;
  tint: string;
  bg: string;
}) {
  return (
    <View style={[styles.miniStat, { backgroundColor: bg }]}>
      <Feather name={iconName} size={16} color={tint} />
      <Text style={[styles.miniStatValue, { color: tint }]}>{value}</Text>
      <Text style={[styles.miniStatLabel, { color: tint, opacity: 0.85 }]}>
        {label}
      </Text>
    </View>
  );
}

function NavCard({
  iconName,
  title,
  subtitle,
  badge,
  onPress,
}: {
  iconName: keyof typeof Feather.glyphMap;
  title: string;
  subtitle: string;
  badge?: string;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.navCard,
        {
          backgroundColor: "#ffffff",
          borderColor: colors.border,
          opacity: pressed ? 0.92 : 1,
        },
      ]}
    >
      <View style={styles.navCardTop}>
        <View
          style={[
            styles.navIcon,
            { backgroundColor: colors.accent, borderColor: colors.primary },
          ]}
        >
          <Feather name={iconName} size={18} color={colors.primary} />
        </View>
        {badge ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{badge}</Text>
          </View>
        ) : null}
      </View>
      <Text style={[styles.navTitle, { color: colors.foreground }]}>
        {title}
      </Text>
      <Text style={[styles.navSubtitle, { color: colors.mutedForeground }]}>
        {subtitle}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },

  hero: {
    paddingHorizontal: 20,
    paddingBottom: 24,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
  },
  heroTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  logoSlot: { width: 110, height: 32 },
  logo: { width: "100%", height: "100%" },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: "rgba(255,255,255,0.12)",
    alignItems: "center",
    justifyContent: "center",
  },

  heroLabel: {
    color: "rgba(255,255,255,0.7)",
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginTop: 18,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  heroTitle: {
    color: "#ffffff",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 22,
    marginTop: 4,
  },
  heroSub: {
    color: "rgba(255,255,255,0.75)",
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginTop: 2,
  },

  statRow: {
    marginTop: 18,
    flexDirection: "row",
    gap: 12,
  },
  bigStat: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  bigStatLabel: {
    color: "rgba(255,255,255,0.75)",
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  bigStatValue: {
    color: "#ffffff",
    fontFamily: "Inter_800ExtraBold",
    fontSize: 26,
    marginTop: 6,
  },
  bigStatHint: {
    color: "rgba(255,255,255,0.7)",
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginTop: 4,
  },

  scrollContent: { paddingHorizontal: 18, paddingTop: 18, gap: 14 },

  miniStats: { flexDirection: "row", gap: 10 },
  miniStat: {
    flex: 1,
    borderRadius: 14,
    padding: 12,
    gap: 4,
  },
  miniStatValue: {
    fontFamily: "Inter_800ExtraBold",
    fontSize: 20,
    marginTop: 4,
  },
  miniStatLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },

  sectionLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 11.5,
    letterSpacing: 0.6,
    textTransform: "uppercase",
    marginTop: 6,
  },

  grid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  navCard: {
    flexBasis: "48%",
    flexGrow: 1,
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 8,
  },
  navCardTop: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  navIcon: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  navTitle: { fontFamily: "Inter_700Bold", fontSize: 15, marginTop: 4 },
  navSubtitle: { fontFamily: "Inter_500Medium", fontSize: 12 },

  badge: {
    backgroundColor: "#dc2626",
    minWidth: 22,
    height: 22,
    borderRadius: 999,
    paddingHorizontal: 7,
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: {
    color: "#ffffff",
    fontFamily: "Inter_700Bold",
    fontSize: 11,
  },

  lifetimeCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    borderWidth: 1,
    borderRadius: 16,
    paddingHorizontal: 14,
    paddingVertical: 14,
    marginTop: 4,
  },
  lifetimeLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.4,
    textTransform: "uppercase",
  },
  lifetimeValue: {
    fontFamily: "Inter_800ExtraBold",
    fontSize: 18,
    marginTop: 2,
  },
});
