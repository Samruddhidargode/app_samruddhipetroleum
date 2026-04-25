import React, { useEffect, useRef } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { useColors } from "@/hooks/useColors";

export default function LoadingSplash() {
  const colors = useColors();
  const fade = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.92)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fade, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 7,
        tension: 60,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fade, scale]);

  return (
    <View style={[styles.container, { backgroundColor: "#ffffff" }]}>
      <Animated.View
        style={[
          styles.logoWrap,
          { opacity: fade, transform: [{ scale }] },
        ]}
      >
        <Image
          source={require("../assets/images/logo.png")}
          style={styles.logo}
          resizeMode="contain"
        />
      </Animated.View>

      <Animated.View style={{ opacity: fade, alignItems: "center" }}>
        <Text style={[styles.brand, { color: "#0a0a0a" }]}>
          Samruddhi Petroleum
        </Text>
        <Text style={[styles.subBrand, { color: colors.mutedForeground }]}>
          Authorised Jio-bp Dealer
        </Text>
      </Animated.View>

      <View style={styles.loaderWrap}>
        <ActivityIndicator size="small" color={colors.primary} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 24,
  },
  logoWrap: {
    width: 240,
    height: 120,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 28,
  },
  logo: {
    width: "100%",
    height: "100%",
  },
  brand: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
    letterSpacing: 0.3,
  },
  subBrand: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginTop: 6,
    letterSpacing: 0.4,
  },
  loaderWrap: {
    position: "absolute",
    bottom: 64,
  },
});
