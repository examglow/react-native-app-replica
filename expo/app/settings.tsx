import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTikoAuth } from "@/lib/tiko-auth";
import { registerForNativePush } from "@/lib/tiko-push";

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile, signOut } = useTikoAuth();
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.isPrivate));
  const [pushStatus, setPushStatus] = useState("Tap to enable");

  async function togglePrivate(next: boolean) {
    setIsPrivate(next);
    await updateProfile({ isPrivate: next });
  }

  async function handleEnablePush() {
    const token = await registerForNativePush();
    if (token) {
      setPushStatus("Enabled");
    } else {
      setPushStatus("Permission needed in iOS Settings");
    }
  }

  function handleLogout() {
    Alert.alert("Log out of Tiko?", "You can sign back in anytime with your email.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/signup");
        },
      },
    ]);
  }

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color="#ffffff" />
        </Pressable>
        <Text style={styles.title}>Settings and privacy</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        <Text style={styles.groupLabel}>How you use Tiko</Text>
        <Pressable style={styles.row} onPress={() => router.replace("/account")}>
          <Ionicons name="person-outline" size={22} color="#ffffff" />
          <Text style={styles.rowText}>Edit profile</Text>
          <Ionicons name="chevron-forward" size={18} color="#52525b" />
        </Pressable>

        <Pressable style={styles.row} onPress={() => void handleEnablePush()}>
          <Ionicons name="notifications-outline" size={22} color="#ffffff" />
          <View style={{ flex: 1 }}>
            <Text style={styles.rowText}>Push notifications</Text>
            <Text style={styles.rowSub}>{pushStatus}</Text>
          </View>
          <Ionicons name="chevron-forward" size={18} color="#52525b" />
        </Pressable>

        <Text style={styles.groupLabel}>Who can see your content</Text>
        <View style={styles.row}>
          <Ionicons name="lock-closed-outline" size={22} color="#ffffff" />
          <Text style={styles.rowText}>Private account</Text>
          <Switch
            value={isPrivate}
            onValueChange={(v) => void togglePrivate(v)}
            trackColor={{ false: "#27272a", true: "#ef4444" }}
            thumbColor="#ffffff"
          />
        </View>

        <Text style={styles.groupLabel}>What you see</Text>
        <Pressable style={styles.row} onPress={() => router.replace("/")}>
          <Ionicons name="options-outline" size={22} color="#ffffff" />
          <Text style={styles.rowText}>Content preferences</Text>
          <Ionicons name="chevron-forward" size={18} color="#52525b" />
        </Pressable>

        <Text style={styles.groupLabel}>Account</Text>
        <View style={styles.row}>
          <Ionicons name="mail-outline" size={22} color="#a1a1aa" />
          <Text style={[styles.rowText, { color: "#a1a1aa" }]}>{user?.email || "No email"}</Text>
        </View>

        <Pressable style={styles.logoutBtn} onPress={handleLogout}>
          <Text style={styles.logoutText}>Log out</Text>
        </Pressable>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  title: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
  scroll: { padding: 16, gap: 6 },
  groupLabel: {
    color: "#71717a",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 13,
  },
  rowText: { flex: 1, color: "#ffffff", fontSize: 15, fontWeight: "500" },
  rowSub: { color: "#71717a", fontSize: 12, marginTop: 1 },
  logoutBtn: {
    marginTop: 28,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#18181b",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(239,68,68,0.4)",
  },
  logoutText: { color: "#f87171", fontSize: 15, fontWeight: "700" },
});
