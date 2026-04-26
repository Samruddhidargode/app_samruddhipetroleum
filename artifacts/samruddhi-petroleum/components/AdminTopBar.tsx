import { Feather } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import React from "react";
import { Platform, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

type Props = {
  label: string;
  title: string;
  showBack?: boolean;
  rightSlot?: React.ReactNode;
};

export default function AdminTopBar({
  label,
  title,
  showBack = true,
  rightSlot,
}: Props) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const webTopInset = Platform.OS === "web" ? 67 : 0;

  return (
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
        {showBack ? (
          <Pressable
            onPress={() => router.back()}
            hitSlop={12}
            style={styles.topBarBack}
          >
            <Feather name="arrow-left" size={20} color="#ffffff" />
          </Pressable>
        ) : null}

        <View style={{ flex: 1 }}>
          <Text style={styles.topBarLabel}>{label}</Text>
          <Text style={styles.topBarTitle}>{title}</Text>
        </View>

        {rightSlot}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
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
});
