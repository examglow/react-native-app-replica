import { setAudioModeAsync } from "expo-audio";
import { router, Stack, usePathname } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { TikoAuthProvider, useTikoAuth } from "@/lib/tiko-auth";
import { registerForNativePush } from "@/lib/tiko-push";
import { TikoUploadProvider } from "@/lib/tiko-upload";

function AuthGate({ children }: { children: React.ReactNode }) {
  const { user, loading } = useTikoAuth();
  const pathname = usePathname();
  const isAuthScreen = pathname === "/signup" || pathname === "/signin";

  useEffect(() => {
    if (loading) return;
    if (!user && !isAuthScreen) {
      router.replace("/signup");
    } else if (user && isAuthScreen) {
      router.replace("/");
    }
  }, [loading, user, isAuthScreen]);

  useEffect(() => {
    if (!user) return;
    void registerForNativePush();
  }, [user?.userId]);

  if (loading) {
    return (
      <View style={styles.splash}>
        <ActivityIndicator color="#ffffff" size="small" />
      </View>
    );
  }

  return <>{children}</>;
}

export default function RootLayout() {
  useEffect(() => {
    setAudioModeAsync({
      playsInSilentMode: true,
      shouldPlayInBackground: false,
      interruptionMode: "mixWithOthers",
    }).catch(() => {});
  }, []);

  return (
    <GestureHandlerRootView style={styles.root}>
      <SafeAreaProvider>
        <TikoAuthProvider>
          <TikoUploadProvider>
            <StatusBar style="light" backgroundColor="#000000" />
            <AuthGate>
              <Stack
                screenOptions={{
                  headerShown: false,
                  contentStyle: { backgroundColor: "#000000" },
                  animation: "none",
                }}
              />
            </AuthGate>
          </TikoUploadProvider>
        </TikoAuthProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000000",
  },
  splash: {
    flex: 1,
    backgroundColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
});
