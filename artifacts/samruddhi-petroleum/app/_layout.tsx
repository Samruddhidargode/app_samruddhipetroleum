import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/inter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import React, { useEffect, useState } from "react";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import LoadingSplash from "@/components/LoadingSplash";
import { AdminProvider } from "@/contexts/AdminContext";
import { SessionProvider } from "@/contexts/SessionContext";
import { ShiftProvider } from "@/contexts/ShiftContext";

SplashScreen.preventAutoHideAsync();

const queryClient = new QueryClient();

function RootLayoutNav() {
  return (
    <Stack screenOptions={{ headerShown: false, animation: "slide_from_right" }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="start-shift" />
      <Stack.Screen name="nozzle-entry" />
      <Stack.Screen name="collections" />
      <Stack.Screen name="reconcile" />
      <Stack.Screen name="shift-submitted" />
      <Stack.Screen name="shift-history" />
      <Stack.Screen name="dashboard" />
      <Stack.Screen name="admin-home" />
      <Stack.Screen name="admin-shifts" />
      <Stack.Screen name="admin-shift-detail" />
      <Stack.Screen name="admin-analytics" />
      <Stack.Screen name="admin-dsms" />
      <Stack.Screen name="admin-settings" />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  const [showAppSplash, setShowAppSplash] = useState(true);

  useEffect(() => {
    if (fontsLoaded || fontError) {
      SplashScreen.hideAsync();
      const t = setTimeout(() => setShowAppSplash(false), 1800);
      return () => clearTimeout(t);
    }
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded && !fontError) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SessionProvider>
            <AdminProvider>
              <ShiftProvider>
                <GestureHandlerRootView style={{ flex: 1 }}>
                  <KeyboardProvider>
                    {showAppSplash ? <LoadingSplash /> : <RootLayoutNav />}
                  </KeyboardProvider>
                </GestureHandlerRootView>
              </ShiftProvider>
            </AdminProvider>
          </SessionProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
