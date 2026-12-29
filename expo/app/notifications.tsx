import { Ionicons } from "@expo/vector-icons";
import { router, useIsFocused } from "expo-router";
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
  video_id?: string | null;
  comment_id?: string | null;
  text?: string;
  message?: string;
  from_name?: string;
  from_handle?: string;
  from_avatar?: string;
  created_at: string;
};

function formatNotifText(item: NotifItem): string {
  const snippet = (item.text || item.message || "").trim();
  if (item.type === "follow") return "started following you";
  if (item.type === "like") return "liked your video";
  if (item.type === "comment") {
    return snippet ? `commented: "${snippet}"` : "commented on your video";
  }
  if (item.type === "reply") {
    return snippet ? `replied: "${snippet}"` : "replied to your comment";
  }
  if (item.type === "comment_like") {
    return snippet ? `liked your comment: "${snippet}"` : "liked your comment";
  }
  return snippet || "interacted with your content";
}

function notifIcon(type: string): { name: keyof typeof Ionicons.glyphMap; color: string } {
  if (type === "comment" || type === "reply") {
    return { name: "chatbubble-ellipses", color: "#38bdf8" };
  }
  if (type === "follow") {
    return { name: "person-add", color: "#22c55e" };
  }
  return { name: "heart", color: "#ef4444" };
}

export default function InboxScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const { user } = useTikoAuth();
  const [tab, setTab] = useState<"messages" | "activity">("messages");
  const [threads, setThreads] = useState<ThreadItem[]>([]);
  const [notifs, setNotifs] = useState<NotifItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasChosenTab, setHasChosenTab] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    try {
      const [t, n] = await Promise.all([tikoApi.getThreads(), tikoApi.getNotifications()]);
      const tList = t as ThreadItem[];
      const nList = n as NotifItem[];
      setThreads(tList);
      setNotifs(nList);
      if (!hasChosenTab && tList.length === 0 && nList.length > 0) {
        setTab("activity");
      }
    } finally {
      setLoading(false);
    }
  }, [user?.userId, hasChosenTab]);

  useEffect(() => {
    if (!isFocused) return;
    void load();
  }, [isFocused, load]);

  function handleNotifPress(item: NotifItem) {
    if (item.video_id && (item.type === "comment" || item.type === "reply" || item.type === "comment_like")) {
      router.replace(`/?v=${encodeURIComponent(item.video_id)}&openComments=1`);
      return;
    }
    if (item.video_id && item.type === "like") {
      router.replace(`/?v=${encodeURIComponent(item.video_id)}`);
      return;
    }
    if (item.from_handle) {
      router.push(`/profile/${encodeURIComponent(item.from_handle)}`);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Inbox</Text>
      </View>

      <View style={styles.tabRow}>
        <Pressable
          style={styles.tabBtn}
          onPress={() => {
            setHasChosenTab(true);
            setTab("messages");
          }}
        >
          <Text style={[styles.tabLabel, tab === "messages" && styles.tabLabelActive]}>Messages</Text>
          {tab === "messages" ? <View style={styles.tabUnderline} /> : null}
        </Pressable>
        <Pressable
          style={styles.tabBtn}
          onPress={() => {
            setHasChosenTab(true);
            setTab("activity");
          }}
        >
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
          refreshing={loading}
          onRefresh={() => void load()}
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
          refreshing={loading}
          onRefresh={() => void load()}
          ListEmptyComponent={
            <View style={styles.emptyBox}>
              <Ionicons name="notifications-outline" size={40} color="#52525b" />
              <Text style={styles.emptyText}>No activity yet</Text>
            </View>
          }
          renderItem={({ item }) => {
            const av = resolveMediaUrl(item.from_avatar);
            const icon = notifIcon(item.type);
            return (
              <Pressable style={styles.row} onPress={() => handleNotifPress(item)}>
                {av ? (
                  <Image source={{ uri: av }} style={styles.avatar} />
                ) : (
                  <View style={[styles.avatar, styles.avatarFallback]}>
                    <Ionicons name={icon.name} size={18} color={icon.color} />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>
                    {item.from_handle ? `@${item.from_handle}` : item.from_name || "Tiko"}
                  </Text>
                  <Text style={styles.sub} numberOfLines={2}>
                    {formatNotifText(item)}
                  </Text>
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
