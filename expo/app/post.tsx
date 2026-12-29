import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import * as MediaLibrary from "expo-media-library/legacy";
import { router, useIsFocused } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  AppState,
  Dimensions,
  FlatList,
  Keyboard,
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

const CATEGORIES = [
  "Art",
  "Music",
  "Science",
  "Gaming",
  "Tech",
  "Animals",
  "Space",
  "Comedy",
  "Action",
  "Anime",
];

const COUNTRIES = [
  "Ghana",
  "Nigeria",
  "United States",
  "United Kingdom",
  "Canada",
  "South Africa",
  "Kenya",
  "France",
  "Germany",
  "Japan",
  "Brazil",
  "India",
];

function formatDuration(sec: number): string {
  const s = Math.max(0, Math.round(sec || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function cleanLocalUri(uri: string): string {
  if (!uri) return "";
  const hashIdx = uri.indexOf("#");
  return hashIdx !== -1 ? uri.slice(0, hashIdx) : uri;
}

function PreviewVideo({
  uri,
  posterUri,
  active,
}: {
  uri: string;
  posterUri: string;
  active: boolean;
}) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const [paused, setPaused] = useState(false);

  const playableUri = cleanLocalUri(uri);
  const canTryVideo =
    playableUri.startsWith("file://") ||
    playableUri.startsWith("http://") ||
    playableUri.startsWith("https://");

  const player = useVideoPlayer(canTryVideo ? playableUri : null, (p) => {
    p.loop = true;
    p.muted = !active;
    p.volume = 1;
    if (active) {
      try {
        p.play();
      } catch {}
    }
  });

  useEffect(() => {
    if (!canTryVideo || !player) return;
    if (active && !paused && !failed) {
      player.muted = false;
      player.volume = 1;
      try {
        player.play();
      } catch {}
    } else {
      player.muted = true;
      try {
        player.pause();
      } catch {}
    }
    return () => {
      try {
        player.muted = true;
        player.pause();
      } catch {}
    };
  }, [active, canTryVideo, failed, paused, player]);

  useEffect(() => {
    if (!canTryVideo || !player) {
      setFailed(true);
      return;
    }
    const sub = player.addListener("statusChange", (ev) => {
      if (ev.status === "readyToPlay") {
        setReady(true);
        setFailed(false);
      } else if (ev.status === "error") {
        setFailed(true);
      }
    });
    return () => {
      sub.remove();
    };
  }, [canTryVideo, player]);

  function togglePlay() {
    if (!canTryVideo || failed || !player) return;
    if (paused) {
      try {
        player.play();
        setPaused(false);
      } catch {}
    } else {
      try {
        player.pause();
        setPaused(true);
      } catch {}
    }
  }

  return (
    <Pressable style={styles.previewMedia} onPress={togglePlay}>
      {/* Always show crisp thumbnail poster underneath so we never flash a blank/broken screen */}
      <ExpoImage source={{ uri: posterUri }} style={StyleSheet.absoluteFill} contentFit="contain" />

      {canTryVideo && !failed ? (
        <VideoView
          player={player}
          style={[StyleSheet.absoluteFill, !ready && { opacity: 0 }]}
          contentFit="contain"
          nativeControls={false}
          allowsPictureInPicture={false}
        />
      ) : null}

      {paused || failed ? (
        <View style={styles.previewBadgeWrap} pointerEvents="none">
          <View style={styles.previewPlayCircle}>
            <Ionicons name="play" size={26} color="#ffffff" style={{ marginLeft: 3 }} />
          </View>
        </View>
      ) : null}
    </Pressable>
  );
}

function OptionToggleRow({
  title,
  desc,
  value,
  onChange,
}: {
  title: string;
  desc: string;
  value: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <View style={styles.optionRow}>
      <View style={styles.optionCopy}>
        <Text style={styles.toggleLabel}>{title}</Text>
        <Text style={styles.optionDesc}>{desc}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ false: "#27272a", true: "#ef4444" }}
        thumbColor="#ffffff"
      />
    </View>
  );
}

export default function PostScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(AppState.currentState === "active");
  const { startUpload } = useTikoUpload();
  const [permission, requestPermission] = MediaLibrary.usePermissions();

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      setAppActive(state === "active");
    });
    return () => sub.remove();
  }, []);

  const [tab, setTab] = useState<"all" | "video" | "photo">("all");
  const [assets, setAssets] = useState<MediaLibrary.Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [resolving, setResolving] = useState(false);
  const [selectMultiple, setSelectMultiple] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [step, setStep] = useState<"gallery" | "compose">("gallery");
  const [resolvedUri, setResolvedUri] = useState<string>("");
  const [resolvedAsset, setResolvedAsset] = useState<MediaLibrary.Asset | null>(null);
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Compose state
  const [caption, setCaption] = useState("");
  const [category, setCategory] = useState("Art");
  const [visibility, setVisibility] = useState<"everyone" | "friends">("everyone");
  const [allowComments, setAllowComments] = useState(true);
  const [highQuality, setHighQuality] = useState(true);
  const [allowReuse, setAllowReuse] = useState(true);
  const [allowVisualSearch, setAllowVisualSearch] = useState(true);
  const [allowDownloads, setAllowDownloads] = useState(true);
  const [audienceControl, setAudienceControl] = useState(false);
  const [targetedCountries, setTargetedCountries] = useState<string[]>([]);
  const [showCountries, setShowCountries] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow",
      () => setKeyboardOpen(true),
    );
    const hide = Keyboard.addListener(
      Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide",
      () => setKeyboardOpen(false),
    );
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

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

  function toggleCountry(name: string) {
    setTargetedCountries((prev) =>
      prev.includes(name) ? prev.filter((c) => c !== name) : [...prev, name],
    );
  }

  async function handleNext() {
    const firstId = selectedIds[0];
    if (!firstId || resolving) return;
    const asset = assets.find((a) => a.id === firstId);
    if (!asset) return;

    setResolving(true);
    try {
      let uri = asset.uri;
      try {
        const info = await MediaLibrary.getAssetInfoAsync(asset.id, {
          shouldDownloadFromNetwork: true,
        });
        if (info.localUri) uri = cleanLocalUri(info.localUri);
      } catch {}
      setResolvedAsset(asset);
      setResolvedUri(uri);
      setStep("compose");
    } finally {
      setResolving(false);
    }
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
      highQuality,
      allowReuse,
      allowVisualSearch,
      allowDownloads,
      audienceControl,
      targetedCountries,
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
          {keyboardOpen ? (
            <Pressable onPress={() => Keyboard.dismiss()} hitSlop={10}>
              <Text style={styles.doneText}>Done</Text>
            </Pressable>
          ) : (
            <View style={{ width: 38 }} />
          )}
        </View>

        <ScrollView
          contentContainerStyle={styles.composeScroll}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
        >
          <View style={styles.previewBox}>
            {isVideo ? (
              <PreviewVideo
                uri={resolvedUri}
                posterUri={resolvedAsset.uri}
                active={isFocused && appActive}
              />
            ) : (
              <ExpoImage
                source={{ uri: resolvedAsset.uri || resolvedUri }}
                style={styles.previewMedia}
                contentFit="contain"
              />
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
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.catRow}
          >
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

          <View style={styles.divider} />

          <View style={styles.optionRow}>
            <View style={styles.optionCopy}>
              <Text style={styles.toggleLabel}>Who can view</Text>
              <Text style={styles.optionDesc}>
                Choose whether everyone on Tiko or only friends can watch.
              </Text>
            </View>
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

          <OptionToggleRow
            title="Allow comments"
            desc="Let viewers leave comments and replies on this post."
            value={allowComments}
            onChange={setAllowComments}
          />

          <OptionToggleRow
            title="Upload in high quality"
            desc="Keep sharper HD clarity when uploading. Uses a bit more data and takes slightly longer."
            value={highQuality}
            onChange={setHighQuality}
          />

          <OptionToggleRow
            title="Allow reuse of content"
            desc="Let other creators duet, stitch, or remix clips from this post."
            value={allowReuse}
            onChange={setAllowReuse}
          />

          <OptionToggleRow
            title="Allow visual search"
            desc="Let people discover your post when searching similar scenes or visuals."
            value={allowVisualSearch}
            onChange={setAllowVisualSearch}
          />

          <OptionToggleRow
            title="Allow downloads"
            desc="Let viewers save a copy of this video or photo to their device."
            value={allowDownloads}
            onChange={setAllowDownloads}
          />

          <OptionToggleRow
            title="Audience control (18+)"
            desc="Limit this post to viewers aged 18 and older only."
            value={audienceControl}
            onChange={setAudienceControl}
          />

          <View style={styles.divider} />

          {/* Targeted Countries */}
          <Pressable
            style={styles.countriesHeader}
            onPress={() => setShowCountries((v) => !v)}
          >
            <View style={styles.optionCopy}>
              <Text style={styles.toggleLabel}>Select targeted countries</Text>
              <Text style={styles.optionDesc}>
                {targetedCountries.length > 0
                  ? `Prioritizing: ${targetedCountries.join(", ")}`
                  : "Worldwide — show your post to everyone, or tap to pick countries."}
              </Text>
            </View>
            <Ionicons
              name={showCountries ? "chevron-up" : "chevron-down"}
              size={20}
              color="#a1a1aa"
            />
          </Pressable>

          {showCountries ? (
            <View style={styles.countryWrap}>
              <Pressable
                style={[
                  styles.countryChip,
                  targetedCountries.length === 0 && styles.countryChipActive,
                ]}
                onPress={() => setTargetedCountries([])}
              >
                <Text
                  style={[
                    styles.countryText,
                    targetedCountries.length === 0 && styles.countryTextActive,
                  ]}
                >
                  Worldwide
                </Text>
              </Pressable>
              {COUNTRIES.map((c) => {
                const active = targetedCountries.includes(c);
                return (
                  <Pressable
                    key={c}
                    style={[styles.countryChip, active && styles.countryChipActive]}
                    onPress={() => toggleCountry(c)}
                  >
                    <Text style={[styles.countryText, active && styles.countryTextActive]}>
                      {c}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          ) : null}
        </ScrollView>

        {!keyboardOpen ? (
          <View style={[styles.composeFooter, { paddingBottom: Math.max(insets.bottom, 12) }]}>
            <Pressable style={styles.postBtn} onPress={handlePost}>
              <Text style={styles.postBtnText}>Post</Text>
            </Pressable>
          </View>
        ) : null}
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
          style={[styles.nextBtn, (selectedIds.length === 0 || resolving) && styles.nextBtnDisabled]}
          disabled={selectedIds.length === 0 || resolving}
          onPress={() => void handleNext()}
        >
          {resolving ? (
            <ActivityIndicator color="#ffffff" size="small" />
          ) : (
            <Text style={styles.nextBtnText}>Next</Text>
          )}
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
    minWidth: 88,
    alignItems: "center",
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
  doneText: { color: "#ef4444", fontSize: 15, fontWeight: "700" },
  composeScroll: { padding: 16, gap: 14, paddingBottom: 40 },
  previewBox: {
    width: "100%",
    height: 240,
    borderRadius: 16,
    backgroundColor: "#111114",
    overflow: "hidden",
  },
  previewMedia: { width: "100%", height: "100%" },
  previewBadgeWrap: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  previewPlayCircle: {
    width: 54,
    height: 54,
    borderRadius: 27,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  captionInput: {
    minHeight: 82,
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
  divider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: "rgba(255,255,255,0.12)",
    marginVertical: 2,
  },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 4,
  },
  optionCopy: { flex: 1, gap: 2 },
  toggleLabel: { color: "#ffffff", fontSize: 15, fontWeight: "600" },
  optionDesc: { color: "#71717a", fontSize: 12, lineHeight: 16 },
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
  countriesHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 4,
  },
  countryWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, paddingTop: 4 },
  countryChip: {
    borderRadius: 999,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
    paddingHorizontal: 13,
    paddingVertical: 7,
    backgroundColor: "#111114",
  },
  countryChipActive: { backgroundColor: "#ef4444", borderColor: "#ef4444" },
  countryText: { color: "#d4d4d8", fontSize: 13, fontWeight: "600" },
  countryTextActive: { color: "#ffffff" },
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
