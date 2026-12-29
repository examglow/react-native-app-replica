import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import * as MediaLibrary from "expo-media-library/legacy";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { resolveMediaUrl, tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";

const { width: SCREEN_W } = Dimensions.get("window");
const PICK_GAP = 2;
const PICK_SIZE = (SCREEN_W - PICK_GAP * 2) / 3;

export default function SetupProfileScreen() {
  const insets = useSafeAreaInsets();
  const { user, updateProfile } = useTikoAuth();

  const [nameVal, setNameVal] = useState(user?.name || "");
  const [username, setUsername] = useState(user?.handle || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [avatarUrl, setAvatarUrl] = useState(resolveMediaUrl(user?.avatar));
  const [coverUrl, setCoverUrl] = useState(resolveMediaUrl(user?.cover));
  const [saving, setSaving] = useState(false);

  const [permission, requestPermission] = MediaLibrary.usePermissions();
  const [pickerTarget, setPickerTarget] = useState<"avatar" | "cover" | null>(null);
  const [galleryPhotos, setGalleryPhotos] = useState<MediaLibrary.Asset[]>([]);
  const [galleryLoading, setGalleryLoading] = useState(false);
  const [uploadingField, setUploadingField] = useState<"avatar" | "cover" | null>(null);

  async function openPhotoPicker(target: "avatar" | "cover") {
    setPickerTarget(target);
    let granted = Boolean(permission?.granted);
    if (!granted) {
      const asked = await requestPermission();
      granted = asked.granted;
    }
    if (!granted) {
      Alert.alert("Photos permission needed", "Allow Photos access to choose an image.");
      setPickerTarget(null);
      return;
    }
    setGalleryLoading(true);
    try {
      const res = await MediaLibrary.getAssetsAsync({
        mediaType: [MediaLibrary.MediaType.photo],
        first: 60,
        sortBy: [MediaLibrary.SortBy.creationTime],
      });
      setGalleryPhotos(res.assets);
    } finally {
      setGalleryLoading(false);
    }
  }

  async function pickPhoto(asset: MediaLibrary.Asset) {
    const target = pickerTarget;
    if (!target) return;
    setPickerTarget(null);
    setUploadingField(target);
    try {
      let uri = asset.uri;
      try {
        const info = await MediaLibrary.getAssetInfoAsync(asset.id, {
          shouldDownloadFromNetwork: true,
        });
        if (info.localUri) uri = info.localUri.split("#")[0] || info.localUri;
      } catch {}
      const uploaded = await tikoApi.uploadLocalMedia(uri, "image/jpeg", () => {});
      if (target === "avatar") setAvatarUrl(resolveMediaUrl(uploaded.url));
      else setCoverUrl(resolveMediaUrl(uploaded.url));
      await updateProfile(target === "avatar" ? { avatar: uploaded.url } : { cover: uploaded.url });
    } catch {
      Alert.alert("Upload failed", "Could not upload image. Please try again.");
    } finally {
      setUploadingField(null);
    }
  }

  async function handleFinish() {
    if (saving) return;
    setSaving(true);
    try {
      const cleanHandle = username
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9_]/g, "");
      await updateProfile({
        name: nameVal.trim() || user?.name || "Tiko User",
        handle: cleanHandle || user?.handle || "user",
        bio: bio.trim(),
        onboarded: true,
      });
      router.replace("/");
    } finally {
      setSaving(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <Pressable onPress={() => router.replace("/onboarding")} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color="#ffffff" />
        </Pressable>
        <Text style={styles.title}>Set up your profile</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 32) }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {/* Cover banner */}
        <Pressable
          style={styles.coverBox}
          onPress={() => void openPhotoPicker("cover")}
          disabled={uploadingField !== null}
        >
          {coverUrl ? (
            <Image source={{ uri: coverUrl }} style={styles.coverImg} resizeMode="cover" />
          ) : null}
          <View style={styles.coverBtn}>
            {uploadingField === "cover" ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Ionicons name="camera-outline" size={20} color="#ffffff" />
            )}
          </View>
        </Pressable>

        {/* Overlapping circular avatar */}
        <View style={styles.avatarWrap}>
          <Pressable
            onPress={() => void openPhotoPicker("avatar")}
            disabled={uploadingField !== null}
          >
            {avatarUrl ? (
              <Image source={{ uri: avatarUrl }} style={styles.avatarImg} />
            ) : (
              <View style={[styles.avatarImg, styles.avatarFallback]}>
                <Text style={styles.avatarInitial}>
                  {(nameVal || username || "U").slice(0, 1).toUpperCase()}
                </Text>
              </View>
            )}
            <View style={styles.avatarBadge}>
              {uploadingField === "avatar" ? (
                <ActivityIndicator color="#ffffff" size="small" />
              ) : (
                <Ionicons name="camera" size={14} color="#ffffff" />
              )}
            </View>
          </Pressable>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.fieldLabel}>NAME</Text>
            <TextInput
              style={styles.fieldInput}
              value={nameVal}
              onChangeText={setNameVal}
              placeholder="Your name"
              placeholderTextColor="#52525b"
            />
          </View>

          <View style={styles.field}>
            <Text style={styles.fieldLabel}>USERNAME</Text>
            <View style={styles.handleRow}>
              <Text style={styles.at}>@</Text>
              <TextInput
                style={[styles.fieldInput, { flex: 1, marginTop: 0 }]}
                value={username}
                onChangeText={(t) =>
                  setUsername(t.toLowerCase().replace(/[^a-z0-9_]/g, ""))
                }
                autoCapitalize="none"
                placeholder="username"
                placeholderTextColor="#52525b"
              />
            </View>
          </View>

          <View style={styles.field}>
            <View style={styles.bioHeader}>
              <Text style={styles.fieldLabel}>BIO</Text>
              <Text style={styles.bioCount}>{bio.length}/80</Text>
            </View>
            <TextInput
              style={[styles.fieldInput, { minHeight: 72, textAlignVertical: "top" }]}
              value={bio}
              onChangeText={(t) => setBio(t.slice(0, 80))}
              multiline
              placeholder="Tell people about yourself..."
              placeholderTextColor="#52525b"
            />
          </View>

          <Pressable
            style={[styles.finishBtn, saving && { opacity: 0.6 }]}
            disabled={saving}
            onPress={() => void handleFinish()}
          >
            {saving ? (
              <ActivityIndicator color="#ffffff" size="small" />
            ) : (
              <Text style={styles.finishText}>Finish Setup</Text>
            )}
          </Pressable>
        </View>
      </ScrollView>

      {/* Single in-app photo picker modal */}
      <Modal
        visible={pickerTarget !== null}
        animationType="slide"
        onRequestClose={() => setPickerTarget(null)}
      >
        <View style={[styles.pickerContainer, { paddingTop: Math.max(insets.top, 8) }]}>
          <View style={styles.pickerHeader}>
            <Pressable onPress={() => setPickerTarget(null)} hitSlop={10}>
              <Ionicons name="close" size={26} color="#ffffff" />
            </Pressable>
            <Text style={styles.pickerTitle}>
              {pickerTarget === "cover" ? "Choose banner" : "Choose profile photo"}
            </Text>
            <View style={{ width: 26 }} />
          </View>

          {galleryLoading ? (
            <View style={styles.pickerCenter}>
              <ActivityIndicator color="#ffffff" size="large" />
            </View>
          ) : (
            <FlatList
              data={galleryPhotos}
              keyExtractor={(item) => item.id}
              numColumns={3}
              columnWrapperStyle={{ gap: PICK_GAP }}
              contentContainerStyle={{ gap: PICK_GAP, paddingBottom: Math.max(insets.bottom, 24) }}
              renderItem={({ item }) => (
                <Pressable style={styles.pickCell} onPress={() => void pickPhoto(item)}>
                  <ExpoImage source={{ uri: item.uri }} style={styles.pickImg} contentFit="cover" />
                </Pressable>
              )}
            />
          )}
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 14,
  },
  title: { color: "#ffffff", fontSize: 17, fontWeight: "600" },
  coverBox: {
    width: "100%",
    height: 144,
    backgroundColor: "#27272a",
    alignItems: "center",
    justifyContent: "center",
  },
  coverImg: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0 },
  coverBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(0,0,0,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarWrap: { alignItems: "center", marginTop: -48 },
  avatarImg: {
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 4,
    borderColor: "#000000",
    backgroundColor: "#3f3f46",
  },
  avatarFallback: { alignItems: "center", justifyContent: "center" },
  avatarInitial: { color: "#ffffff", fontSize: 34, fontWeight: "800" },
  avatarBadge: {
    position: "absolute",
    right: 0,
    bottom: 0,
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#dc2626",
    borderWidth: 2,
    borderColor: "#000000",
    alignItems: "center",
    justifyContent: "center",
  },
  form: { paddingHorizontal: 20, marginTop: 24, gap: 18 },
  field: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: "#27272a", paddingBottom: 8 },
  fieldLabel: { color: "#71717a", fontSize: 11, fontWeight: "700", letterSpacing: 0.6 },
  fieldInput: { color: "#ffffff", fontSize: 15, marginTop: 6, paddingVertical: 4 },
  handleRow: { flexDirection: "row", alignItems: "center", marginTop: 4 },
  at: { color: "#71717a", fontSize: 15, marginRight: 2 },
  bioHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  bioCount: { color: "#52525b", fontSize: 12 },
  finishBtn: {
    marginTop: 14,
    height: 48,
    borderRadius: 12,
    backgroundColor: "#dc2626",
    alignItems: "center",
    justifyContent: "center",
  },
  finishText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },

  pickerContainer: { flex: 1, backgroundColor: "#000000" },
  pickerHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.12)",
  },
  pickerTitle: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
  pickerCenter: { flex: 1, alignItems: "center", justifyContent: "center" },
  pickCell: { width: PICK_SIZE, height: PICK_SIZE, backgroundColor: "#18181b" },
  pickImg: { width: "100%", height: "100%" },
});
