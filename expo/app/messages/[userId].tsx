import { Ionicons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { resolveMediaUrl, tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";

type Peer = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
};

type MessageItem = {
  id: string;
  sender_id: string;
  recipient_id: string;
  text: string;
  created_at: string;
};

export default function ChatScreen() {
  const { userId } = useLocalSearchParams<{ userId: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useTikoAuth();
  const [peer, setPeer] = useState<Peer | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const listRef = useRef<FlatList<MessageItem>>(null);

  const load = useCallback(async () => {
    if (!userId) return;
    try {
      const data = (await tikoApi.getMessages(String(userId))) as {
        peer?: Peer | null;
        messages?: MessageItem[];
      };
      if (data?.peer) setPeer(data.peer);
      if (Array.isArray(data?.messages)) setMessages(data.messages);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    void load();
    const t = setInterval(() => void load(), 6000);
    return () => clearInterval(t);
  }, [load]);

  async function handleSend() {
    const clean = text.trim();
    if (!clean || !userId) return;
    setText("");
    const optimistic: MessageItem = {
      id: `tmp_${Date.now()}`,
      sender_id: user?.userId || "",
      recipient_id: String(userId),
      text: clean,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, optimistic]);
    setTimeout(() => listRef.current?.scrollToEnd({ animated: true }), 50);
    await tikoApi.sendMessage(peer?.id || String(userId), clean);
    void load();
  }

  const av = resolveMediaUrl(peer?.avatar);

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      {/* Floating frosted-style header */}
      <View style={[styles.header, { top: Math.max(insets.top, 8) }]}>
        <Pressable style={styles.backBtn} onPress={() => router.back()}>
          <Ionicons name="chevron-back" size={22} color="#ffffff" />
        </Pressable>

        <Pressable
          style={styles.pill}
          onPress={() => {
            if (peer?.handle) router.push(`/profile/${encodeURIComponent(peer.handle)}`);
          }}
        >
          {av ? (
            <Image source={{ uri: av }} style={styles.headerAvatar} />
          ) : (
            <View style={[styles.headerAvatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>
                {(peer?.name || peer?.handle || "U").slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.headerName} numberOfLines={1}>
            {peer?.handle ? peer.handle : peer?.name || "Chat"}
          </Text>
          <Ionicons name="chevron-forward" size={14} color="#a1a1aa" />
        </Pressable>

        <View style={{ width: 38 }} />
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#a855f7" />
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{
            paddingTop: Math.max(insets.top, 8) + 64,
            paddingHorizontal: 12,
            paddingBottom: 14,
            gap: 6,
          }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: false })}
          renderItem={({ item }) => {
            const mine = item.sender_id === user?.userId;
            return (
              <View style={[styles.msgRow, mine ? styles.msgRowMine : styles.msgRowOther]}>
                {!mine ? (
                  av ? (
                    <Image source={{ uri: av }} style={styles.smallAvatar} />
                  ) : (
                    <View style={[styles.smallAvatar, styles.avatarFallback]}>
                      <Text style={{ color: "#fff", fontSize: 10, fontWeight: "700" }}>
                        {(peer?.handle || "U").slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )
                ) : null}

                {mine ? (
                  <LinearGradient
                    colors={["#c026d3", "#7c3aed", "#4f46e5"]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[styles.bubble, styles.bubbleMine]}
                  >
                    <Text style={styles.bubbleText}>{item.text}</Text>
                  </LinearGradient>
                ) : (
                  <View style={[styles.bubble, styles.bubbleOther]}>
                    <Text style={styles.bubbleText}>{item.text}</Text>
                  </View>
                )}
              </View>
            );
          }}
        />
      )}

      {/* Pill composer */}
      <View style={[styles.composerWrap, { paddingBottom: Math.max(insets.bottom, 10) }]}>
        <View style={styles.composer}>
          <TextInput
            style={styles.input}
            placeholder="Message..."
            placeholderTextColor="#71717a"
            value={text}
            onChangeText={setText}
            multiline
          />
          <Pressable
            style={[styles.sendBtn, !text.trim() && { opacity: 0.4 }]}
            disabled={!text.trim()}
            onPress={() => void handleSend()}
          >
            <Ionicons name="arrow-up" size={18} color="#ffffff" />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  header: {
    position: "absolute",
    left: 12,
    right: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    zIndex: 20,
  },
  backBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(24,24,27,0.85)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.16)",
    alignItems: "center",
    justifyContent: "center",
  },
  pill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "rgba(24,24,27,0.88)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.16)",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
    maxWidth: "65%",
  },
  headerAvatar: { width: 26, height: 26, borderRadius: 13 },
  avatarFallback: { backgroundColor: "#27272a", alignItems: "center", justifyContent: "center" },
  avatarInitial: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  headerName: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  msgRow: { flexDirection: "row", alignItems: "flex-end", gap: 6 },
  msgRowMine: { justifyContent: "flex-end" },
  msgRowOther: { justifyContent: "flex-start" },
  smallAvatar: { width: 24, height: 24, borderRadius: 12 },
  bubble: { maxWidth: "78%", paddingHorizontal: 14, paddingVertical: 10, borderRadius: 20 },
  bubbleMine: { borderBottomRightRadius: 6 },
  bubbleOther: { backgroundColor: "#27272a", borderBottomLeftRadius: 6 },
  bubbleText: { color: "#ffffff", fontSize: 15, lineHeight: 20 },
  composerWrap: { paddingHorizontal: 12, paddingTop: 6 },
  composer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#18181b",
    borderRadius: 26,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.14)",
    paddingLeft: 16,
    paddingRight: 6,
    paddingVertical: 5,
  },
  input: { flex: 1, color: "#ffffff", fontSize: 15, maxHeight: 100, paddingVertical: 6 },
  sendBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#7c3aed",
    alignItems: "center",
    justifyContent: "center",
  },
});
