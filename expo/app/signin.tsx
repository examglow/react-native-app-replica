import * as Linking from "expo-linking";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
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
import Svg, { Path } from "react-native-svg";

import { API_BASE } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";

function GoogleIcon() {
  return (
    <Svg width={20} height={20} viewBox="0 0 48 48">
      <Path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <Path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <Path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <Path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.18 1.48-4.97 2.31-8.16 2.31-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </Svg>
  );
}

export default function SignInScreen() {
  const { signInWithEmail, signInWithOAuthSession } = useTikoAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSignIn() {
    const clean = email.trim().toLowerCase();
    if (!clean || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      const res = await signInWithEmail(clean, needsPassword ? password : undefined);
      if (res.ok) {
        router.replace(res.onboarded ? "/" : "/onboarding");
      } else if (res.needsPassword) {
        setNeedsPassword(true);
        setError(res.error || "Enter your password to sign in.");
      } else {
        setError(res.error || "Could not sign in.");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogle() {
    setError("");
    try {
      const redirectUrl = Linking.createURL("/signin");
      const authUrl = `${API_BASE}/api/auth/google?redirect=${encodeURIComponent(redirectUrl)}`;
      const result = await WebBrowser.openAuthSessionAsync(authUrl, redirectUrl);
      if (result.type === "success" && result.url) {
        const parsed = Linking.parse(result.url);
        const session = parsed.queryParams?.session;
        if (typeof session === "string" && session) {
          setBusy(true);
          const done = await signInWithOAuthSession(session);
          setBusy(false);
          if (done.ok) {
            router.replace(done.onboarded ? "/" : "/onboarding");
            return;
          }
          setError(done.error || "Google sign-in failed.");
        } else if (parsed.queryParams?.error) {
          setError("Google sign-in was cancelled or failed. Try again.");
        }
      }
    } catch {
      setError("Could not open Google sign-in.");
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
            resizeMode="cover"
          />
          <Text style={styles.title}>Welcome back</Text>
          <Text style={styles.subtitle}>Sign in to continue watching</Text>
        </View>

        <View style={styles.form}>
          <TextInput
            style={styles.input}
            placeholder="Your email address"
            placeholderTextColor="#71717a"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={(t) => {
              setEmail(t);
              setNeedsPassword(false);
              if (error) setError("");
            }}
          />
          {needsPassword ? (
            <TextInput
              style={styles.input}
              placeholder="Your password"
              placeholderTextColor="#71717a"
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              returnKeyType="go"
              onSubmitEditing={handleSignIn}
              autoFocus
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
              <Text style={styles.buttonText}>
                {needsPassword ? "Sign In" : "Continue with Email"}
              </Text>
            )}
          </Pressable>
        </View>

        <View style={styles.dividerRow}>
          <View style={styles.dividerLine} />
          <Text style={styles.dividerText}>or</Text>
          <View style={styles.dividerLine} />
        </View>

        <Pressable style={styles.googleBtn} onPress={() => void handleGoogle()} disabled={busy}>
          <GoogleIcon />
          <Text style={styles.googleText}>Continue with Google</Text>
        </Pressable>

        <Pressable style={styles.linkRow} onPress={() => router.replace("/signup")}>
          <Text style={styles.linkMuted}>New to Tiko? </Text>
          <Text style={styles.linkBold}>Create account</Text>
        </Pressable>

        <View style={styles.spacer} />

        <Text style={styles.footer}>
          By continuing you agree to Tiko's{" "}
          <Text
            style={styles.footerLink}
            onPress={() => void WebBrowser.openBrowserAsync(`${API_BASE}/terms`)}
          >
            Terms of Service
          </Text>{" "}
          and{" "}
          <Text
            style={styles.footerLink}
            onPress={() => void WebBrowser.openBrowserAsync(`${API_BASE}/privacy`)}
          >
            Privacy Policy
          </Text>
          .
        </Text>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  inner: { flex: 1, paddingHorizontal: 24, paddingTop: 72 },
  brand: { alignItems: "center" },
  logo: { width: 88, height: 88, borderRadius: 16 },
  title: { color: "#ffffff", fontSize: 28, fontWeight: "700", letterSpacing: -0.5, marginTop: 16 },
  subtitle: { color: "#a1a1aa", fontSize: 14, textAlign: "center", marginTop: 4 },
  form: { marginTop: 40, gap: 12 },
  input: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#18181b",
    borderWidth: 1,
    borderColor: "#27272a",
    color: "#ffffff",
    paddingHorizontal: 16,
    fontSize: 15,
  },
  error: { color: "#f87171", fontSize: 13 },
  button: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#000000", fontSize: 15, fontWeight: "600" },
  dividerRow: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 20 },
  dividerLine: { flex: 1, height: StyleSheet.hairlineWidth, backgroundColor: "#27272a" },
  dividerText: { color: "#71717a", fontSize: 13 },
  googleBtn: {
    marginTop: 16,
    height: 48,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#3f3f46",
    backgroundColor: "#18181b",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  googleText: { color: "#ffffff", fontSize: 15, fontWeight: "500" },
  linkRow: { flexDirection: "row", justifyContent: "center", marginTop: 24 },
  linkMuted: { color: "#a1a1aa", fontSize: 14 },
  linkBold: { color: "#ffffff", fontSize: 14, fontWeight: "600", textDecorationLine: "underline" },
  spacer: { flex: 1 },
  footer: {
    color: "#52525b",
    fontSize: 12,
    lineHeight: 18,
    textAlign: "center",
    paddingHorizontal: 8,
    paddingBottom: 24,
  },
  footerLink: { color: "#a1a1aa", textDecorationLine: "underline" },
});
