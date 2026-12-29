import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { TikoBottomNav } from "@/components/TikoBottomNav";
import { type FeedVideo, resolveMediaUrl, tikoApi } from "@/lib/tiko-api";

type Creator = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
  followers_count: number;
  videos_count: number;
};

const CATEGORIES = ["All", "Art", "Music", "Science", "Gaming", "Tech", "Animals", "Space", "Comedy", "Action", "Anime"];

export default function SearchScreen() {
  const insets = useSafeAreaInsets();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [creators, setCreators] = useState<Creator[]>([]);
  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (q: string, cat: string) => {
    setLoading(true);
    try {
      const [c, v] = await Promise.all([
        tikoApi.getCreators(q),
        tikoApi.feed({
          q: q || undefined,
          category: cat !== "All" ? cat : undefined,
        }),
      ]);
      setCreators(c as Creator[]);
      setVideos(v);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(query.trim(), category), 200);
    return () => clearTimeout(t);
  }, [query, category, load]);

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Discover</Text>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#71717a" />
          <TextInput
            style={styles.searchInput}
            placeholder="Search videos or accounts..."
            placeholderTextColor="#71717a"
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
          />
          {query ? (
            <Pressable onPress={() => setQuery("")}>
              <Ionicons name="close-circle" size={18} color="#71717a" />
            </Pressable>
          ) : null}
        </View>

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
      </View>

      {loading ? (
        <View style={styles.center}>
          <ActivityIndicator color="#ffffff" />
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          {creators.length > 0 ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Accounts</Text>
              {creators.map((c) => {
                const av = resolveMediaUrl(c.avatar);
                return (
                  <Pressable
                    key={c.id}
                    style={styles.creatorRow}
                    onPress={() => router.push(`/profile/${encodeURIComponent(c.handle || c.id)}`)}
                  >
                    {av ? (
                      <Image source={{ uri: av }} style={styles.avatar} />
                    ) : (
                      <View style={[styles.avatar, styles.avatarFallback]}>
                        <Text style={styles.avatarInitial}>
                          {(c.name || c.handle || "U").slice(0, 1).toUpperCase()}
                        </Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={styles.creatorName}>{c.name || c.handle}</Text>
                      <Text style={styles.creatorHandle}>
                        @{c.handle} · {c.followers_count || 0} followers
                      </Text>
                    </View>
                    <Ionicons name="chevron-forward" size={18} color="#52525b" />
                  </Pressable>
                );
              })}
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Videos</Text>
            {videos.length === 0 ? (
              <Text style={styles.emptyText}>No matching videos found.</Text>
            ) : (
              <FlatList
                data={videos}
                keyExtractor={(item) => item.id}
                numColumns={3}
                scrollEnabled={false}
                columnWrapperStyle={{ gap: 2 }}
                contentContainerStyle={{ gap: 2 }}
                renderItem={({ item }) => (
                  <Pressable
                    style={styles.gridItem}
                    onPress={() => router.replace("/")}
                  >
                    {item.thumbnail_url || item.media_type === "image" ? (
                      <Image
                        source={{ uri: item.thumbnail_url || item.video_url }}
                        style={styles.gridImg}
                        resizeMode="cover"
                      />
                    ) : (
                      <View style={styles.gridPlaceholder}>
                        <Ionicons name="play" size={24} color="#a1a1aa" />
                      </View>
                    )}
                    <View style={styles.gridOverlay}>
                      <Text style={styles.gridHandle} numberOfLines={1}>
                        @{item.creator_handle}
                      </Text>
                    </View>
                  </Pressable>
                )}
              />
            )}
          </View>
        </ScrollView>
      )}

      <TikoBottomNav />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: { paddingHorizontal: 14, gap: 10, paddingBottom: 8 },
  title: { color: "#ffffff", fontSize: 24, fontWeight: "800" },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#18181b",
    borderRadius: 12,
    paddingHorizontal: 12,
    height: 42,
  },
  searchInput: { flex: 1, color: "#ffffff", fontSize: 15 },
  catRow: { gap: 8, paddingVertical: 2 },
  catChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
    backgroundColor: "#18181b",
  },
  catChipActive: { backgroundColor: "#ffffff" },
  catText: { color: "#a1a1aa", fontSize: 13, fontWeight: "600" },
  catTextActive: { color: "#000000" },
  center: { flex: 1, alignItems: "center", justifyContent: "center" },
  scroll: { paddingBottom: 24, gap: 18 },
  section: { gap: 10 },
  sectionTitle: { color: "#a1a1aa", fontSize: 13, fontWeight: "700", paddingHorizontal: 14 },
  creatorRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  avatar: { width: 44, height: 44, borderRadius: 22 },
  avatarFallback: { backgroundColor: "#27272a", alignItems: "center", justifyContent: "center" },
  avatarInitial: { color: "#ffffff", fontSize: 16, fontWeight: "700" },
  creatorName: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  creatorHandle: { color: "#71717a", fontSize: 13 },
  emptyText: { color: "#71717a", fontSize: 14, paddingHorizontal: 14 },
  gridItem: { flex: 1 / 3, aspectRatio: 3 / 4, backgroundColor: "#18181b" },
  gridImg: { width: "100%", height: "100%" },
  gridPlaceholder: { flex: 1, alignItems: "center", justifyContent: "center" },
  gridOverlay: {
    position: "absolute",
    left: 6,
    right: 6,
    bottom: 6,
  },
  gridHandle: {
    color: "#ffffff",
    fontSize: 11,
    fontWeight: "600",
    textShadowColor: "rgba(0,0,0,0.85)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
});
