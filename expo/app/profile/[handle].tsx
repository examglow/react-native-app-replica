import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TikoBottomNav } from "@/components/TikoBottomNav";
import { API_BASE, type FeedVideo, resolveMediaUrl, tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";

type ProfileData = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  cover: string;
  bio: string;
  followers_count: number;
  following_count: number;
  total_likes: number;
  total_views: number;
  is_following: boolean;
};

export default function ProfileScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const insets = useSafeAreaInsets();
  const { user } = useTikoAuth();
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    if (!handle) return;
    setLoading(true);
    try {
      const p = (await tikoApi.getUserByHandle(String(handle))) as ProfileData | null;
      setProfile(p);
      if (p?.id) {
        const v = await tikoApi.feed({ creatorId: p.id });
        setVideos(v);
      }
    } finally {
      setLoading(false);
    }
  }, [handle]);

  useEffect(() => {
    void load();
  }, [load]);

  async function toggleFollow() {
    if (!profile) return;
    const res = (await tikoApi.toggleFollow(profile.id)) as { following?: boolean };
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            is_following: Boolean(res.following),
            followers_count: Math.max(0, prev.followers_count + (res.following ? 1 : -1)),
          }
        : prev,
    );
  }

  async function handleShare() {
    if (!profile) return;
    try {
      await Share.share({
        message: `Check out @${profile.handle} on Tiko\n${API_BASE}/profile/${profile.handle}`,
      });
    } catch {}
  }

  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color="#ffffff" />
      </View>
    );
  }

  if (!profile) {
    return (
      <View style={[styles.container, styles.center]}>
        <Text style={styles.emptyText}>Profile not found</Text>
        <Pressable style={styles.backFallback} onPress={() => router.back()}>
          <Text style={{ color: "#000000", fontWeight: "700" }}>Go back</Text>
        </Pressable>
      </View>
    );
  }

  const isMe = profile.id === user?.userId;
  const avatar = resolveMediaUrl(profile.avatar);
  const cover = resolveMediaUrl(profile.cover);

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        <View style={styles.bannerWrap}>
          {cover ? (
            <Image source={{ uri: cover }} style={styles.bannerImg} resizeMode="cover" />
          ) : (
            <View style={styles.bannerFallback} />
          )}
          <View style={[styles.bannerTopBar, { top: Math.max(insets.top, 8) }]}>
            <Pressable style={styles.circleBtn} onPress={() => router.back()}>
              <Ionicons name="chevron-back" size={22} color="#ffffff" />
            </Pressable>
            <Pressable style={styles.circleBtn} onPress={() => void handleShare()}>
              <Ionicons name="share-outline" size={20} color="#ffffff" />
            </Pressable>
          </View>
        </View>

        <View style={styles.profileInfo}>
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.avatar} />
          ) : (
            <View style={[styles.avatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>
                {(profile.name || profile.handle || "U").slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.displayName}>{profile.name || profile.handle}</Text>
          <Text style={styles.handleText}>@{profile.handle}</Text>
          {profile.bio ? <Text style={styles.bioText}>{profile.bio}</Text> : null}

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{profile.following_count ?? 0}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{profile.followers_count ?? 0}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{profile.total_likes ?? 0}</Text>
              <Text style={styles.statLabel}>Likes</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{profile.total_views ?? 0}</Text>
              <Text style={styles.statLabel}>Views</Text>
            </View>
          </View>

          {!isMe ? (
            <View style={styles.actionRow}>
              <Pressable
                style={[styles.followBtn, profile.is_following && styles.followingBtn]}
                onPress={() => void toggleFollow()}
              >
                <Text
                  style={[styles.followText, profile.is_following && { color: "#ffffff" }]}
                >
                  {profile.is_following ? "Following" : "Follow"}
                </Text>
              </Pressable>
              <Pressable
                style={styles.messageBtn}
                onPress={() => router.push(`/messages/${encodeURIComponent(profile.id)}`)}
              >
                <Text style={styles.messageText}>Message</Text>
              </Pressable>
            </View>
          ) : null}
        </View>

        <View style={styles.sectionHeader}>
          <Ionicons name="grid-outline" size={18} color="#ffffff" />
          <Text style={styles.sectionTitle}>Posts ({videos.length})</Text>
        </View>

        {videos.length === 0 ? (
          <Text style={[styles.emptyText, { textAlign: "center", marginTop: 28 }]}>
            No posts yet
          </Text>
        ) : (
          <FlatList
            data={videos}
            keyExtractor={(item) => item.id}
            numColumns={3}
            scrollEnabled={false}
            columnWrapperStyle={{ gap: 2 }}
            contentContainerStyle={{ gap: 2 }}
            renderItem={({ item }) => (
              <Pressable style={styles.gridItem} onPress={() => router.replace("/")}>
                {item.thumbnail_url || item.media_type === "image" ? (
                  <Image
                    source={{ uri: item.thumbnail_url || item.video_url }}
                    style={styles.gridImg}
                    resizeMode="cover"
                  />
                ) : (
                  <View style={styles.gridPlaceholder}>
                    <Ionicons name="play" size={22} color="#a1a1aa" />
                  </View>
                )}
              </Pressable>
            )}
          />
        )}
      </ScrollView>

      <TikoBottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  center: { alignItems: "center", justifyContent: "center", gap: 12 },
  emptyText: { color: "#71717a", fontSize: 15 },
  backFallback: { backgroundColor: "#ffffff", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  bannerWrap: { width: "100%", height: 140, backgroundColor: "#18181b" },
  bannerImg: { width: "100%", height: "100%" },
  bannerFallback: { flex: 1, backgroundColor: "#18181b" },
  bannerTopBar: {
    position: "absolute",
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
  },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: { paddingHorizontal: 16, marginTop: -36, gap: 6 },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: "#000000" },
  avatarFallback: { backgroundColor: "#27272a", alignItems: "center", justifyContent: "center" },
  avatarInitial: { color: "#ffffff", fontSize: 30, fontWeight: "800" },
  displayName: { color: "#ffffff", fontSize: 21, fontWeight: "800", marginTop: 4 },
  handleText: { color: "#a1a1aa", fontSize: 14 },
  bioText: { color: "#e4e4e7", fontSize: 14, lineHeight: 19 },
  statsRow: { flexDirection: "row", gap: 22, marginTop: 8 },
  statBox: { flexDirection: "row", alignItems: "baseline", gap: 5 },
  statNum: { color: "#ffffff", fontSize: 16, fontWeight: "800" },
  statLabel: { color: "#71717a", fontSize: 13 },
  actionRow: { flexDirection: "row", gap: 10, marginTop: 10 },
  followBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  followingBtn: { backgroundColor: "#27272a" },
  followText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  messageBtn: {
    flex: 1,
    height: 42,
    borderRadius: 10,
    backgroundColor: "#18181b",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.2)",
    alignItems: "center",
    justifyContent: "center",
  },
  messageText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    marginTop: 12,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  sectionTitle: { color: "#ffffff", fontSize: 14, fontWeight: "700" },
  gridItem: { flex: 1 / 3, aspectRatio: 3 / 4, backgroundColor: "#18181b" },
  gridImg: { width: "100%", height: "100%" },
  gridPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
});
