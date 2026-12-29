import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TikoBottomNav } from "@/components/TikoBottomNav";
import { resolveMediaUrl, tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";

type ThreadItem = {
  peer_id: string;
  peer_name: string;
  peer_handle: string;
  peer_avatar: string;
  last_text: string;
  unread_count: number;
};

type NotifItem = {
  id: string;
  type: string;
  message: string;
  from_name?: string;
  from_handle?: string;
  from_avatar?: string;
  created_at: string;
};

export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const { user } = useTikoAuth();
  const [tab, setTab] = useState<"messages" | "activity">("messages");
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [t, n] = await Promise.all([tikoApi.getThreads(), tikoApi.getNotifications()]);
      setThreads(t as ThreadItem[]);
      setNotifs(n as NotifItem[]);
    } finally {
      setLoading(false);
    }
  }, [user?.userId]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Inbox</Text>
      </View>

      <View style={styles.tabRow}>
        <Pressable style={styles.tabBtn} onPress={() => setTab("messages")}>
          <Text style={[styles.tabLabel, tab === "messages" && styles.tabLabelActive]}>Messages</Text>
          {tab === "messages" ? <View style={styles.tabUnderline} /> : null}
        </Pressable>
        <Pressable style={styles.tabBtn} onPress={() => setTab("activity")}>
          <Text style={[styles.tabLabel, tab === "activity" && styles.tabLabelActive]}>Activity</Text>
          {tab === "activity" ? <View style={styles.tabUnderline} /> : null}
        </Pressable>
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#ffffff" />
        </View>
      ) : tab === "messages" ? (
        <FlatList
          data={threads}
          keyExtractor={(item) => item.peer_id}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="chatbubbles-outline" size={40} color="#52525b" />
              <Text style={styles.emptyText}>No messages yet</Text>
            </View>
          }
          renderItem={({ item }) => {
            const av = resolveMediaUrl(item.peer_avatar);
            return (
              <Pressable
                style={styles.row}
                onPress={() => router.push(`/messages/${encodeURIComponent(item.peer_id)}`)}
              >
                {av ? (
                  <Image source={{ uri: av }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Text style={styles.avatarInitial}>
                      {(item.peer_name || item.peer_handle || "U").slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{item.peer_name || `@${item.peer_handle}`}</Text>
                  <Text style={styles.sub} numberOfLines={1}>
                    {item.last_text}
                  </Text>
                </View>
                {item.unread_count > 0 ? (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{item.unread_count}</Text>
                  </View>
                ) : null}
              </Pressable>
            );
          }}
        />
      ) : (
        <FlatList
          data={notifs}
          keyExtractor={(item, i) => item.id || String(i)}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="notifications-outline" size={40} color="#52525b" />
              <Text style={styles.emptyText}>No activity yet</Text>
            </View>
          }
          renderItem={({ item }) => {
            const av = resolveMediaUrl(item.from_avatar);
            return (
              <Pressable
                style={styles.row}
                onPress={() => {
                  if (item.from_handle) {
                    router.push(`/profile/${encodeURIComponent(item.from_handle)}`);
                  }
                }}
              >
                {av ? (
                  <Image source={{ uri: av }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Ionicons name="heart" size={18} color="#ef4444" />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {item.from_handle ? `@${item.from_handle}` : item.from_name || "Tiko"}
                  </Text>
                  <Text style={styles.sub}>{item.message || item.type}</Text>
                </View>
              </Pressable>
            );
          }}
        />
      )}

      <TikoBottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: { paddingHorizontal: 14, paddingBottom: 6 },
  title: { color: "#ffffff", fontSize: 24, fontWeight: "800" },
  tabRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.12)",
  },
  tabBtn: { flex: 1, alignItems: "center", paddingVertical: 11 },
  tabLabel: { color: "#71717a", fontSize: 15, fontWeight: "600" },
  tabLabelActive: { color: "#ffffff" },
  tabUnderline: {
    position: "absolute",
    bottom: 0,
    width: 56,
    height: 2,
    backgroundColor: "#ffffff",
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  emptyBox: { alignItems: "center", justifyContent: "center", paddingTop: 80, gap: 10 },
  emptyText: { color: "#71717a", fontSize: 15 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  avatar: { width: 46, height: 46, borderRadius: 23 },
  avatarFallback: { backgroundColor: "#27272a", alignItems: "center", justifyContent: "center" },
  avatarInitial: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
  name: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  sub: { color: "#a1a1aa", fontSize: 13, marginTop: 2 },
  badge: {
    minWidth: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 5,
  },
  badgeText: { color: "#ffffff", fontSize: 11, fontWeight: "700" },
});
