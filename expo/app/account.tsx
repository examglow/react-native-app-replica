import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TikoBottomNav } from "@/components/TikoBottomNav";
import { API_BASE, type FeedVideo, resolveMediaUrl, tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";
import { useTikoUpload } from "@/lib/tiko-upload";

type MeStats = {
  followers_count?: number;
  following_count?: number;
  videos_count?: number;
  total_likes?: number;
  total_views?: number;
};

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useTikoAuth();
  const { jobs, completedVersion } = useTikoUpload();
  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [stats, setStats] = useState<MeStats>({});
  const [loading, setLoading] = useState(true);

  const [editOpen, setEditOpen] = useState(false);
  const [name, setName] = useState(user?.name || "");
  const [handle, setHandle] = useState(user?.handle || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const [me, vids] = await Promise.all([
        tikoApi.getMe() as Promise<MeStats | null>,
        tikoApi.feed({ creatorId: user.userId }),
      ]);
      if (me) setStats(me);
      setVideos(vids);
    } finally {
      setLoading(false);
    }
  }, [user?.userId]);

  useEffect(() => {
    void load();
  }, [load, completedVersion]);

  async function saveEdit() {
    setSaving(true);
    try {
      await updateProfile({
        name: name.trim(),
        handle: handle.trim().toLowerCase().replace(/[^a-z0-9_]/g, "_"),
        bio: bio.trim(),
      });
      setEditOpen(false);
    } finally {
      setSaving(false);
    }
  }

  async function handleShare() {
    try {
      await Share.share({
        message: `Check out @${user?.handle} on Tiko\n${API_BASE}/profile/${user?.handle}`,
      });
    } catch {}
  }

  const avatar = resolveMediaUrl(user?.avatar);
  const cover = resolveMediaUrl(user?.cover);
  const activeJob = jobs[0];

  return (
    <View style={styles.container}>
      <ScrollView contentContainerStyle={{ paddingBottom: 24 }}>
        {/* Flush cover banner */}
        <View style={styles.bannerWrap}>
          {cover ? (
            <Image source={{ uri: cover }} style={styles.bannerImg} resizeMode="cover" />
          ) : (
            <View style={styles.bannerFallback} />
          )}

          {/* Top-left Settings + Top-right Pencil edit */}
          <View style={[styles.bannerTopBar, { top: Math.max(insets.top, 8) }]}>
            <Pressable style={styles.circleBtn} onPress={() => router.push("/settings")}>
              <Ionicons name="settings-outline" size={22} color="#ffffff" />
            </Pressable>
            <View style={styles.bannerRightGroup}>
              {activeJob ? (
                <View style={styles.uploadChip}>
                  <Text style={styles.uploadChipText}>
                    {activeJob.status === "error" ? "Err" : `${activeJob.progress}%`}
                  </Text>
                </View>
              ) : null}
              <Pressable
                style={styles.circleBtn}
                onPress={() => {
                  setName(user?.name || "");
                  setHandle(user?.handle || "");
                  setBio(user?.bio || "");
                  setEditOpen(true);
                }}
              >
                <Ionicons name="pencil" size={20} color="#ffffff" />
              </Pressable>
            </View>
          </View>
        </View>

        <View style={styles.profileInfo}>
          <View style={styles.avatarRow}>
            {avatar ? (
              <Image source={{ uri: avatar }} style={styles.avatar} />
            ) : (
              <View style={[styles.avatar, styles.avatarFallback]}>
                <Text style={styles.avatarInitial}>
                  {(user?.name || user?.handle || "U").slice(0, 1).toUpperCase()}
                </Text>
              </View>
            )}
            <Pressable style={styles.shareBtn} onPress={() => void handleShare()}>
              <Ionicons name="share-outline" size={18} color="#ffffff" />
              <Text style={styles.shareText}>Share</Text>
            </Pressable>
          </View>

          <Text style={styles.displayName}>{user?.name || user?.handle}</Text>
          <Text style={styles.handleText}>@{user?.handle}</Text>
          {user?.bio ? <Text style={styles.bioText}>{user.bio}</Text> : null}

          <View style={styles.statsRow}>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{stats.following_count ?? 0}</Text>
              <Text style={styles.statLabel}>Following</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{stats.followers_count ?? 0}</Text>
              <Text style={styles.statLabel}>Followers</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{stats.total_likes ?? 0}</Text>
              <Text style={styles.statLabel}>Likes</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statNum}>{stats.total_views ?? 0}</Text>
              <Text style={styles.statLabel}>Views</Text>
            </View>
          </View>
        </View>

        <View style={styles.sectionHeader}>
          <Ionicons name="grid-outline" size={18} color="#ffffff" />
          <Text style={styles.sectionTitle}>Posts ({videos.length})</Text>
        </View>

        {loading ? (
          <ActivityIndicator color="#ffffff" style={{ marginTop: 28 }} />
        ) : videos.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>No posts yet</Text>
            <Pressable style={styles.postCta} onPress={() => router.replace("/post")}>
              <Text style={styles.postCtaText}>Create a post</Text>
            </Pressable>
          </View>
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

      {/* Edit Profile Modal */}
      <Modal visible={editOpen} transparent animationType="slide" onRequestClose={() => setEditOpen(false)}>
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : "height"}
        >
          <Pressable style={{ flex: 1 }} onPress={() => setEditOpen(false)} />
          <View style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Edit profile</Text>
              <Pressable onPress={() => setEditOpen(false)}>
                <Ionicons name="close" size={24} color="#a1a1aa" />
              </Pressable>
            </View>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12 }}>
              <TextInput
                style={styles.input}
                placeholder="Display name"
                placeholderTextColor="#71717a"
                value={name}
                onChangeText={setName}
              />
              <TextInput
                style={styles.input}
                placeholder="Username"
                placeholderTextColor="#71717a"
                autoCapitalize="none"
                value={handle}
                onChangeText={setHandle}
              />
              <TextInput
                style={[styles.input, { height: 84, textAlignVertical: "top", paddingTop: 12 }]}
                placeholder="Bio"
                placeholderTextColor="#71717a"
                multiline
                value={bio}
                onChangeText={setBio}
              />
              <Pressable style={styles.saveBtn} onPress={() => void saveEdit()} disabled={saving}>
                <Text style={styles.saveBtnText}>{saving ? "Saving..." : "Save changes"}</Text>
              </Pressable>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  bannerWrap: { width: "100%", height: 140, backgroundColor: "#18181b" },
  bannerImg: { width: "100%", height: "100%" },
  bannerFallback: { flex: 1, backgroundColor: "#18181b" },
  bannerTopBar: {
    position: "absolute",
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  bannerRightGroup: { flexDirection: "row", alignItems: "center", gap: 8 },
  uploadChip: {
    backgroundColor: "rgba(24,24,27,0.9)",
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.25)",
  },
  uploadChipText: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  circleBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: { paddingHorizontal: 16, marginTop: -36, gap: 6 },
  avatarRow: { flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" },
  avatar: { width: 84, height: 84, borderRadius: 42, borderWidth: 3, borderColor: "#000000" },
  avatarFallback: { backgroundColor: "#27272a", alignItems: "center", justifyContent: "center" },
  avatarInitial: { color: "#ffffff", fontSize: 30, fontWeight: "800" },
  shareBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: "#18181b",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
  },
  shareText: { color: "#ffffff", fontSize: 13, fontWeight: "600" },
  displayName: { color: "#ffffff", fontSize: 21, fontWeight: "800", marginTop: 4 },
  handleText: { color: "#a1a1aa", fontSize: 14 },
  bioText: { color: "#e4e4e7", fontSize: 14, lineHeight: 19 },
  statsRow: { flexDirection: "row", gap: 22, marginTop: 8 },
  statBox: { flexDirection: "row", alignItems: "baseline", gap: 5 },
  statNum: { color: "#ffffff", fontSize: 16, fontWeight: "800" },
  statLabel: { color: "#71717a", fontSize: 13 },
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
  emptyBox: { alignItems: "center", gap: 12, paddingTop: 32 },
  emptyText: { color: "#71717a", fontSize: 14 },
  postCta: { backgroundColor: "#ffffff", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  postCtaText: { color: "#000000", fontWeight: "700", fontSize: 14 },
  gridItem: { flex: 1 / 3, aspectRatio: 3 / 4, backgroundColor: "#18181b" },
  gridImg: { width: "100%", height: "100%" },
  gridPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },

  modalBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  modalSheet: {
    backgroundColor: "#111114",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    padding: 18,
    gap: 12,
  },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  modalTitle: { color: "#ffffff", fontSize: 18, fontWeight: "700" },
  input: {
    height: 46,
    borderRadius: 12,
    backgroundColor: "#18181b",
    color: "#ffffff",
    paddingHorizontal: 14,
    fontSize: 15,
  },
  saveBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  saveBtnText: { color: "#000000", fontWeight: "700", fontSize: 15 },
});
