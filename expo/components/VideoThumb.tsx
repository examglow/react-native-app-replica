import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import { useVideoPlayer, VideoView } from "expo-video";
import { StyleSheet, Text, View } from "react-native";

import type { FeedVideo } from "@/lib/tiko-api";

function formatViews(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(Math.max(0, n || 0));
}

function LiveVideoFrame({ uri }: { uri: string }) {
  const player = useVideoPlayer(uri, (p) => {
    p.muted = true;
    p.loop = false;
    p.pause();
  });
  return (
    <VideoView
      player={player}
      style={StyleSheet.absoluteFill}
      contentFit="cover"
      nativeControls={false}
      allowsPictureInPicture={false}
    />
  );
}

export function VideoThumb({ item }: { item: FeedVideo }) {
  const isImage = item.media_type === "image";
  const thumbUri = item.thumbnail_url || (isImage ? item.video_url : "");

  return (
    <View style={styles.wrap}>
      {thumbUri ? (
        <ExpoImage source={{ uri: thumbUri }} style={StyleSheet.absoluteFill} contentFit="cover" />
      ) : item.video_url ? (
        <LiveVideoFrame uri={item.video_url} />
      ) : (
        <View style={styles.placeholder}>
          <Ionicons name="videocam-outline" size={22} color="#52525b" />
        </View>
      )}

      {/* Subtle bottom gradient-like scrim + play icon & view count */}
      <View style={styles.viewPill}>
        <Ionicons name="play" size={11} color="#ffffff" />
        <Text style={styles.viewText}>{formatViews(item.view_count || 0)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: "#18181b", overflow: "hidden" },
  placeholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  viewPill: {
    position: "absolute",
    left: 6,
    bottom: 6,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    backgroundColor: "rgba(0,0,0,0.45)",
    paddingHorizontal: 5,
    paddingVertical: 2,
    borderRadius: 6,
  },
  viewText: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "700",
    textShadowColor: "rgba(0,0,0,0.8)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
});
