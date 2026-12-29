import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";

import { useTikoAuth } from "@/lib/tiko-auth";

export default function SignInScreen() {
  const { signInWithEmail } = useTikoAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSignIn() {
    const clean = email.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await signInWithEmail(clean, password || undefined);
      if (res.ok) {
        router.replace("/");
      } else if (res.needsPassword) {
        setNeedsPassword(true);
        setError("Enter your password to sign in.");
      } else {
        setError(res.error || "Could not sign in.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        style={styles.inner}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.brand}>
          <Image
            source={require("../assets/icon.png")}
            style={styles.logo}
            resizeMode="contain"
          />
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to continue to Tiko.</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Email address"
            placeholderTextColor="#71717a"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />
          {needsPassword ? (
            <TextInput
              style={styles.input}
              placeholder="Password"
              placeholderTextColor="#71717a"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              returnKeyType="go"
              onSubmitEditing={handleSignIn}
            />
          ) : null}
          {error ? <Text style={styles.error}>{error}</Text> : null}
          <Pressable
            style={[styles.button, busy && styles.buttonDisabled]}
            onPress={handleSignIn}
            disabled={busy}
          >
            {busy ? (
              <ActivityIndicator color="#000000" size="small" />
            ) : (
              <Text style={styles.buttonText}>Sign in</Text>
            )}
          </Pressable>
        </View>

        <Pressable style={styles.linkRow} onPress={() => router.replace("/signup")}>
          <Text style={styles.linkMuted}>New to Tiko? </Text>
          <Text style={styles.linkBold}>Create account</Text>
        </Pressable>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  inner: { flex: 1, justifyContent: "center", paddingHorizontal: 24, gap: 28 },
  brand: { alignItems: "center", gap: 10 },
  logo: { width: 84, height: 84, borderRadius: 20, marginBottom: 4 },
  title: { color: "#ffffff", fontSize: 28, fontWeight: "800", letterSpacing: -0.5 },
  subtitle: { color: "#a1a1aa", fontSize: 14, textAlign: "center" },
  form: { gap: 12 },
  input: {
    height: 50,
    borderRadius: 14,
    backgroundColor: "#18181b",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
    color: "#ffffff",
    paddingHorizontal: 16,
    fontSize: 15,
  },
  error: { color: "#f87171", fontSize: 13 },
  button: {
    height: 50,
    borderRadius: 14,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#000000", fontSize: 15, fontWeight: "700" },
  linkRow: { flexDirection: "row", justifyContent: "center" },
  linkMuted: { color: "#a1a1aa", fontSize: 14 },
  linkBold: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
});
