import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import * as MediaLibrary from "expo-media-library/legacy";
import { router } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Dimensions,
  FlatList,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTikoUpload } from "@/lib/tiko-upload";

const { width: SCREEN_W } = Dimensions.get("window");
const CELL_GAP = 2;
const CELL_W = (SCREEN_W - CELL_GAP * 2) / 3;
const CELL_H = Math.round((CELL_W * 4) / 3);

const CATEGORIES = ["Art", "Music", "Science", "Gaming", "Tech", "Animals", "Space", "Comedy", "Action", "Anime"];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function PreviewVideo({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = true;
    p.muted = false;
    p.volume = 1;
    p.play();
  });
  return (
    <VideoView
      player={player}
      style={styles.previewMedia}
      contentFit="contain"
      nativeControls={false}
    />
  );
}

export default function PostScreen() {
  const insets = useSafeAreaInsets();
  const { startUpload } = useTikoUpload();
  const [permission, requestPermission] = MediaLibrary.usePermissions();

  const [tab, setTab] = useState<"all" | "video" | "photo">("all");
  const [assets, setAssets] = useState<MediaLibrary.Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectMultiple, setSelectMultiple] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [step, setStep] = useState<"gallery" | "compose">("gallery");
  const [resolvedUri, setResolvedUri] = useState<string>("");
  const [resolvedAsset, setResolvedAsset] = useState<MediaLibrary.Asset | null>(null);

  // Compose state
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState("Art");
  const [visibility, setVisibility] = useState<"everyone" | "friends">("everyone");
  const [allowComments, setAllowComments] = useState(true);

  const loadGallery = useCallback(async () => {
    setLoading(true);
    try {
      const mediaType =
        tab === "video"
          ? [MediaLibrary.MediaType.video]
          : tab === "photo"
            ? [MediaLibrary.MediaType.photo]
            : [MediaLibrary.MediaType.video, MediaLibrary.MediaType.photo];

      const res = await MediaLibrary.getAssetsAsync({
        mediaType,
        first: 90,
        sortBy: [MediaLibrary.SortBy.creationTime],
      });
      setAssets(res.assets);
    } finally {
      setLoading(false);
    }
  }, [tab]);

  useEffect(() => {
    if (!permission) return;
    if (!permission.granted && permission.canAskAgain) {
      void requestPermission();
      return;
    }
    if (permission.granted) {
      void loadGallery();
    }
  }, [permission?.granted, permission?.canAskAgain, requestPermission, loadGallery]);

  function toggleAsset(asset: MediaLibrary.Asset) {
    if (selectMultiple) {
      setSelectedIds((prev) =>
        prev.includes(asset.id) ? prev.filter((id) => id !== asset.id) : [...prev, asset.id],
      );
    } else {
      setSelectedIds([asset.id]);
    }
  }

  async function handleNext() {
    const firstId = selectedIds[0];
    if (!firstId) return;
    const asset = assets.find((a) => a.id === firstId);
    if (!asset) return;

    let uri = asset.uri;
    try {
      const info = await MediaLibrary.getAssetInfoAsync(asset.id);
      if (info.localUri) uri = info.localUri;
    } catch {}
    setResolvedAsset(asset);
    setResolvedUri(uri);
    setStep("compose");
  }

  function handlePost() {
    if (!resolvedAsset || !resolvedUri) return;
    const isVideo = resolvedAsset.mediaType === MediaLibrary.MediaType.video;
    const mimeType = isVideo ? "video/mp4" : "image/jpeg";
    startUpload({
      uri: resolvedUri,
      mimeType,
      mediaType: isVideo ? "video" : "image",
      caption: caption.trim(),
      category,
      visibility,
      allowComments,
    });
    router.replace("/");
  }

  if (step === "compose" && resolvedAsset) {
    const isVideo = resolvedAsset.mediaType === MediaLibrary.MediaType.video;
    return (
      <KeyboardAvoidingView
        style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}
        behavior={Platform.OS === "ios" ? "padding" : undefined}
      >
        <View style={styles.composeHeader}>
          <Pressable onPress={() => setStep("gallery")} hitSlop={10}>
            <Ionicons name="chevron-back" size={26} color="#ffffff" />
          </Pressable>
          <Text style={styles.composeTitle}>New post</Text>
          <View style={{ width: 26 }} />
        </View>

        <ScrollView contentContainerStyle={styles.composeScroll}>
          <View style={styles.previewBox}>
            {isVideo ? (
              <PreviewVideo uri={resolvedUri} />
            ) : (
              <ExpoImage source={{ uri: resolvedUri }} style={styles.previewMedia} contentFit="contain" />
            )}
          </View>

          <TextInput
            style={styles.captionInput}
            placeholder="Write a caption..."
            placeholderTextColor="#71717a"
            multiline
            value={caption}
            onChangeText={setCaption}
            maxLength={300}
          />

          <Text style={styles.fieldLabel}>Category</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.catRow}>
            {CATEGORIES.map((c) => {
              const active = category === c;
              return (
                <Pressable
                  key={c}
                  style={[styles.catChip, active && styles.catChipActive]}
                  onPress={() => setCategory(c)}
                >
                  <Text style={[styles.catText, active && styles.catTextActive]}>{c}</Text>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Who can view</Text>
            <View style={styles.visGroup}>
              <Pressable
                style={[styles.visBtn, visibility === "everyone" && styles.visBtnActive]}
                onPress={() => setVisibility("everyone")}
              >
                <Text style={[styles.visText, visibility === "everyone" && styles.visTextActive]}>
                  Everyone
                </Text>
              </Pressable>
              <Pressable
                style={[styles.visBtn, visibility === "friends" && styles.visBtnActive]}
                onPress={() => setVisibility("friends")}
              >
                <Text style={[styles.visText, visibility === "friends" && styles.visTextActive]}>
                  Friends
                </Text>
              </Pressable>
            </View>
          </View>

          <View style={styles.toggleRow}>
            <Text style={styles.toggleLabel}>Allow comments</Text>
            <Switch
              value={allowComments}
              onValueChange={setAllowComments}
              trackColor={{ false: "#27272a", true: "#ef4444" }}
              thumbColor="#ffffff"
            />
          </View>
        </ScrollView>

        <View style={[styles.composeFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
          <Pressable style={styles.postBtn} onPress={handlePost}>
            <Text style={styles.postBtnText}>Post</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}>
      {/* TikTok-style top bar */}
      <View style={styles.galleryHeader}>
        <Pressable onPress={() => router.replace("/")} hitSlop={12}>
          <Ionicons name="close" size={28} color="#ffffff" />
        </Pressable>
        <View style={styles.recentsPill}>
          <Text style={styles.recentsText}>Recents</Text>
          <Ionicons name="chevron-down" size={16} color="#ffffff" />
        </View>
        <View style={{ width: 28 }} />
      </View>

      {/* Filter tabs */}
      <View style={styles.tabRow}>
        {(
          [
            ["all", "All"],
            ["video", "Videos"],
            ["photo", "Photos"],
          ] as const
        ).map(([key, label]) => {
          const active = tab === key;
          return (
            <Pressable key={key} style={styles.tabBtn} onPress={() => setTab(key)}>
              <Text style={[styles.tabLabel, active && styles.tabLabelActive]}>{label}</Text>
              {active ? <View style={styles.tabUnderline} /> : null}
            </Pressable>
          );
        })}
      </View>

      {/* Full native Photos permission gate */}
      {!permission?.granted ? (
        <View style={styles.permBox}>
          <Ionicons name="images-outline" size={48} color="#71717a" />
          <Text style={styles.permTitle}>Allow full Photos access</Text>
          <Text style={styles.permDesc}>
            Tiko needs access to your camera roll so you can see and pick all your videos and photos here.
          </Text>
          <Pressable style={styles.permBtn} onPress={() => void requestPermission()}>
            <Text style={styles.permBtnText}>Allow Access</Text>
          </Pressable>
        </View>
      ) : loading ? (
        <View style={styles.permBox}>
          <ActivityIndicator color="#ffffff" size="large" />
        </View>
      ) : (
        <FlatList
          data={assets}
          keyExtractor={(item) => item.id}
          numColumns={3}
          columnWrapperStyle={{ gap: CELL_GAP }}
          contentContainerStyle={{ gap: CELL_GAP, paddingBottom: 96 }}
          renderItem={({ item }) => {
            const idx = selectedIds.indexOf(item.id);
            const selected = idx !== -1;
            return (
              <Pressable style={styles.cell} onPress={() => toggleAsset(item)}>
                <ExpoImage source={{ uri: item.uri }} style={styles.cellImg} contentFit="cover" />
                {item.mediaType === MediaLibrary.MediaType.video ? (
                  <Text style={styles.durationText}>{formatDuration(item.duration)}</Text>
                ) : null}
                <View style={[styles.ring, selected && styles.ringSelected]}>
                  {selected ? (
                    <Text style={styles.ringNum}>{selectMultiple ? idx + 1 : "✓"}</Text>
                  ) : null}
                </View>
              </Pressable>
            );
          }}
        />
      )}

      {/* Bottom bar: Select multiple + Next */}
      <View style={[styles.galleryFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <Pressable
          style={styles.multiRow}
          onPress={() => {
            setSelectMultiple((v) => !v);
            if (selectMultiple && selectedIds.length > 1) {
              setSelectedIds(selectedIds.slice(0, 1));
            }
          }}
        >
          <View style={[styles.multiCircle, selectMultiple && styles.multiCircleActive]}>
            {selectMultiple ? <Ionicons name="checkmark" size={14} color="#ffffff" /> : null}
          </View>
          <Text style={styles.multiText}>Select multiple</Text>
        </Pressable>

        <Pressable
          style={[styles.nextBtn, selectedIds.length === 0 && styles.nextBtnDisabled]}
          disabled={selectedIds.length === 0}
          onPress={() => void handleNext()}
        >
          <Text style={styles.nextBtnText}>Next</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  galleryHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  recentsPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: "#18181b",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  recentsText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  tabRow: {
    flexDirection: "row",
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.12)",
  },
  tabBtn: { flex: 1, alignItems: "center", paddingVertical: 12 },
  tabLabel: { color: "#71717a", fontSize: 15, fontWeight: "600" },
  tabLabelActive: { color: "#ffffff" },
  tabUnderline: {
    position: "absolute",
    bottom: 0,
    width: 44,
    height: 2,
    backgroundColor: "#ffffff",
  },
  permBox: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 32,
    gap: 12,
  },
  permTitle: { color: "#ffffff", fontSize: 19, fontWeight: "700" },
  permDesc: { color: "#a1a1aa", fontSize: 14, textAlign: "center", lineHeight: 20 },
  permBtn: {
    marginTop: 6,
    backgroundColor: "#ef4444",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 999,
  },
  permBtnText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  cell: { width: CELL_W, height: CELL_H, backgroundColor: "#18181b", overflow: "hidden" },
  cellImg: { width: "100%", height: "100%" },
  durationText: {
    position: "absolute",
    right: 6,
    bottom: 6,
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  ring: {
    position: "absolute",
    top: 7,
    right: 7,
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 1.8,
    borderColor: "#ffffff",
    backgroundColor: "rgba(0,0,0,0.28)",
    alignItems: "center",
    justifyContent: "center",
  },
  ringSelected: { backgroundColor: "#ef4444", borderColor: "#ef4444" },
  ringNum: { color: "#ffffff", fontSize: 12, fontWeight: "800" },
  galleryFooter: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(9,9,11,0.96)",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.1)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingTop: 12,
  },
  multiRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  multiCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 1.5,
    borderColor: "#a1a1aa",
    alignItems: "center",
    justifyContent: "center",
  },
  multiCircleActive: { backgroundColor: "#ef4444", borderColor: "#ef4444" },
  multiText: { color: "#ffffff", fontSize: 14, fontWeight: "600" },
  nextBtn: {
    backgroundColor: "#ef4444",
    paddingHorizontal: 28,
    paddingVertical: 11,
    borderRadius: 10,
  },
  nextBtnDisabled: { backgroundColor: "#27272a", opacity: 0.6 },
  nextBtnText: { color: "#ffffff", fontSize: 15, fontWeight: "700" },

  composeHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 10,
  },
  composeTitle: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
  composeScroll: { padding: 16, gap: 16, paddingBottom: 40 },
  previewBox: {
    width: "100%",
    height: 280,
    borderRadius: 16,
    backgroundColor: "#111114",
    overflow: "hidden",
  },
  previewMedia: { width: "100%", height: "100%" },
  captionInput: {
    minHeight: 86,
    borderRadius: 14,
    backgroundColor: "#18181b",
    color: "#ffffff",
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 15,
    textAlignVertical: "top",
  },
  fieldLabel: { color: "#a1a1aa", fontSize: 13, fontWeight: "700" },
  catRow: { gap: 8 },
  catChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  catChipActive: { backgroundColor: "#ffffff", borderColor: "#ffffff" },
  catText: { color: "#d4d4d8", fontSize: 13, fontWeight: "600" },
  catTextActive: { color: "#000000" },
  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 6,
  },
  toggleLabel: { color: "#ffffff", fontSize: 15, fontWeight: "600" },
  visGroup: { flexDirection: "row", gap: 6 },
  visBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#18181b",
  },
  visBtnActive: { backgroundColor: "#ffffff" },
  visText: { color: "#a1a1aa", fontSize: 13, fontWeight: "600" },
  visTextActive: { color: "#000000" },
  composeFooter: {
    paddingHorizontal: 16,
    paddingTop: 10,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.1)",
  },
  postBtn: {
    height: 50,
    borderRadius: 12,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  postBtnText: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
});
