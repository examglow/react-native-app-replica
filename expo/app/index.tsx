import { Ionicons } from "@expo/vector-icons";
import { router, useIsFocused, useLocalSearchParams } from "expo-router";
import { useVideoPlayer, VideoView } from "expo-video";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  AppState,
  Dimensions,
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
import { API_BASE, type CommentItem, type FeedVideo, resolveMediaUrl, tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";
import { useTikoUpload } from "@/lib/tiko-upload";

const { height: SCREEN_H } = Dimensions.get("screen");

type AlgoState = {
  moreTopics: string[];
  lessTopics: string[];
  suggestions: string[];
  summary: string;
};

function cleanCaption(item: FeedVideo): string {
  const raw = (item.description || item.title || "").trim();
  const lower = raw.toLowerCase();
  if (!raw || lower === "untitled" || lower === "untitled video" || lower === "photo post") {
    return "";
  }
  return raw;
}

function formatCount(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

function VideoSlide({
  item,
  height,
  bottomInset,
  isActive,
  isOwn,
  onToggleLike,
  onDoubleTapLike,
  onToggleSave,
  onToggleFollow,
  onOpenComments,
}: {
  item: FeedVideo;
  height: number;
  bottomInset: number;
  isActive: boolean;
  isOwn: boolean;
  onToggleLike: (v: FeedVideo) => void;
  onDoubleTapLike: (v: FeedVideo) => void;
  onToggleSave: (v: FeedVideo) => void;
  onToggleFollow: (v: FeedVideo) => void;
  onOpenComments: (v: FeedVideo) => void;
}) {
  const isImage = item.media_type === "image";
  const [paused, setPaused] = useState(false);
  const lastTapRef = useRef(0);
  const singleTapTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const heartScale = useRef(new Animated.Value(0)).current;
  const heartOpacity = useRef(new Animated.Value(0)).current;

  const player = useVideoPlayer(isImage ? null : item.video_url, (p) => {
    p.loop = true;
    p.muted = !isActive;
    p.volume = 1;
    if (isActive) p.play();
  });

  useEffect(() => {
    if (!isActive) setPaused(false);
  }, [isActive]);

  useEffect(() => {
    if (isImage || !player) return;
    if (isActive && !paused) {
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
      if (isActive) {
        try {
          player.muted = true;
          player.pause();
        } catch {}
      }
    };
  }, [isActive, isImage, paused, player]);

  useEffect(() => {
    return () => {
      if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    };
  }, []);

  function triggerHeartBurst() {
    heartScale.setValue(0.3);
    heartOpacity.setValue(1);
    Animated.parallel([
      Animated.spring(heartScale, {
        toValue: 1.15,
        friction: 5,
        tension: 120,
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(220),
        Animated.timing(heartOpacity, {
          toValue: 0,
          duration: 380,
          useNativeDriver: true,
        }),
      ]),
    ]).start();
  }

  function handleMediaTap() {
    const now = Date.now();
    if (now - lastTapRef.current < 260) {
      if (singleTapTimerRef.current) {
        clearTimeout(singleTapTimerRef.current);
        singleTapTimerRef.current = null;
      }
      lastTapRef.current = 0;
      triggerHeartBurst();
      onDoubleTapLike(item);
      return;
    }
    lastTapRef.current = now;
    if (singleTapTimerRef.current) clearTimeout(singleTapTimerRef.current);
    singleTapTimerRef.current = setTimeout(() => {
      singleTapTimerRef.current = null;
      if (!isImage) setPaused((p) => !p);
    }, 260);
  }

  const caption = cleanCaption(item);
  const avatar = item.creator_avatar ? resolveMediaUrl(item.creator_avatar) : "";

  async function handleShare() {
    try {
      await Share.share({
        message: caption
          ? `${caption} — @${item.creator_handle} on Tiko\n${API_BASE}`
          : `@${item.creator_handle} on Tiko\n${API_BASE}`,
      });
    } catch {}
  }

  return (
    <View style={[styles.slide, { height }]}>
      {isImage ? (
        <Image
          source={{ uri: item.video_url || item.thumbnail_url }}
          style={StyleSheet.absoluteFill}
          resizeMode="cover"
        />
      ) : (
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          allowsPictureInPicture={false}
        />
      )}

      {/* Full-screen tap surface: single tap pauses/plays, double tap likes */}
      <Pressable style={StyleSheet.absoluteFill} onPress={handleMediaTap}>
        {paused && !isImage ? (
          <View style={styles.pauseOverlay} pointerEvents="none">
            <View style={styles.pauseCircle}>
              <Ionicons name="play" size={38} color="rgba(255,255,255,0.9)" style={{ marginLeft: 4 }} />
            </View>
          </View>
        ) : null}

        <Animated.View
          pointerEvents="none"
          style={[
            styles.heartBurst,
            { opacity: heartOpacity, transform: [{ scale: heartScale }] },
          ]}
        >
          <Ionicons name="heart" size={110} color="#ef4444" />
        </Animated.View>
      </Pressable>

      {/* Bottom-left creator handle + caption (no view count) */}
      <View style={[styles.metaCol, { bottom: bottomInset }]} pointerEvents="box-none">
        <Pressable
          style={styles.authorRow}
          onPress={() => router.push(`/profile/${encodeURIComponent(item.creator_handle || item.creator_id)}`)}
        >
          {avatar ? (
            <Image source={{ uri: avatar }} style={styles.metaAvatar} />
          ) : (
            <View style={[styles.metaAvatar, styles.avatarFallback]}>
              <Text style={styles.avatarInitial}>
                {(item.creator_handle || item.creator_name || "U").slice(0, 1).toUpperCase()}
              </Text>
            </View>
          )}
          <Text style={styles.handleText}>@{item.creator_handle || "user"}</Text>
        </Pressable>
        {caption ? (
          <Text style={styles.captionText} numberOfLines={3}>
            {caption}
          </Text>
        ) : null}
      </View>

      {/* Right actions rail */}
      <View style={[styles.actionsCol, { bottom: bottomInset + 2 }]}>
        {!isOwn ? (
          <Pressable style={styles.followBtn} onPress={() => onToggleFollow(item)}>
            <Ionicons
              name={item.is_following ? "checkmark" : "add"}
              size={18}
              color="#ffffff"
            />
          </Pressable>
        ) : null}

        <Pressable style={styles.actionBtn} onPress={() => onToggleLike(item)}>
          <Ionicons
            name={item.liked_by_user ? "heart" : "heart-outline"}
            size={32}
            color={item.liked_by_user ? "#ef4444" : "#ffffff"}
          />
          <Text style={styles.actionCount}>{formatCount(item.like_count || 0)}</Text>
        </Pressable>

        <Pressable style={styles.actionBtn} onPress={() => onOpenComments(item)}>
          <Ionicons name="chatbubble-ellipses-outline" size={29} color="#ffffff" />
          <Text style={styles.actionCount}>{formatCount(item.comment_count || 0)}</Text>
        </Pressable>

        <Pressable style={styles.actionBtn} onPress={() => onToggleSave(item)}>
          <Ionicons
            name={item.saved_by_user ? "bookmark" : "bookmark-outline"}
            size={28}
            color={item.saved_by_user ? "#facc15" : "#ffffff"}
          />
          <Text style={styles.actionCount}>{formatCount(item.save_count || 0)}</Text>
        </Pressable>

        <Pressable style={styles.actionBtn} onPress={handleShare}>
          <Ionicons name="arrow-redo-outline" size={28} color="#ffffff" />
        </Pressable>
      </View>
    </View>
  );
}

export default function HomeScreen() {
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [appActive, setAppActive] = useState(AppState.currentState === "active");
  const {
    algo: algoParam,
    v: videoParam,
    openComments: openCommentsParam,
  } = useLocalSearchParams<{ algo?: string; v?: string; openComments?: string }>();
  const { user } = useTikoAuth();
  const { jobs, completedVersion, dismissJob } = useTikoUpload();
  const listRef = useRef<FlatList<FeedVideo>>(null);
  const handledDeepLinkRef = useRef<string>("");

  useEffect(() => {
    const sub = AppState.addEventListener("change", (state) => {
      setAppActive(state === "active");
    });
    return () => sub.remove();
  }, []);

  const [videos, setVideos] = useState<FeedVideo[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [feedHeight, setFeedHeight] = useState(Math.max(480, SCREEN_H));
  const navOverlayOffset = Math.max(insets.bottom, 6) + 70;

  // Algorithm slide-down modal
  const [algoOpen, setAlgoOpen] = useState(false);
  const [algo, setAlgo] = useState<AlgoState>({
    moreTopics: [],
    lessTopics: [],
    suggestions: [],
    summary: "Tell Tiko what you want to see more of.",
  });
  const [newMore, setNewMore] = useState("");
  const [newLess, setNewLess] = useState("");

  // Comments 80%/20% slide-up modal
  const [commentVideo, setCommentVideo] = useState<FeedVideo | null>(null);
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);

  const watchStartRef = useRef<{ videoId: string; startedAt: number } | null>(null);
  const viewedIdsRef = useRef<Set<string>>(new Set());

  const loadFeed = useCallback(async (isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const list = await tikoApi.feed();
      setVideos(list);
      setActiveIndex(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    void loadFeed();
  }, [user?.userId, completedVersion, loadFeed]);

  useEffect(() => {
    if (algoParam === "1" && user) {
      void openAlgorithm();
    }
  }, [algoParam, user?.userId]);

  useEffect(() => {
    if (!videoParam || videos.length === 0) return;
    const key = `${videoParam}_${openCommentsParam || ""}`;
    if (handledDeepLinkRef.current === key) return;
    const idx = videos.findIndex((item) => item.id === videoParam);
    if (idx === -1) return;
    handledDeepLinkRef.current = key;
    setActiveIndex(idx);
    setTimeout(() => {
      try {
        listRef.current?.scrollToIndex({ index: idx, animated: false });
      } catch {}
    }, 60);
    if (openCommentsParam === "1") {
      const target = videos[idx];
      if (target) void openComments(target);
    }
  }, [videoParam, openCommentsParam, videos]);

  // Live-poll comments every 4s while the Comments modal is open so other devices appear in real time
  useEffect(() => {
    if (!commentVideo) return;
    const videoId = commentVideo.id;
    const timer = setInterval(() => {
      void tikoApi.getComments(videoId).then((list) => {
        setComments(list);
        setVideos((prev) =>
          prev.map((item) =>
            item.id === videoId ? { ...item, comment_count: list.length } : item,
          ),
        );
      });
    }, 4000);
    return () => clearInterval(timer);
  }, [commentVideo?.id]);

  // Track views & watch time when active video changes
  useEffect(() => {
    const current = videos[activeIndex];
    const now = Date.now();
    const prev = watchStartRef.current;
    if (prev && prev.videoId !== current?.id) {
      const watchMs = Math.max(0, now - prev.startedAt);
      void tikoApi.trackWatchEvent({
        videoId: prev.videoId,
        watchMs,
        durationMs: 15000,
        completed: watchMs >= 10000,
        skipped: watchMs < 2500,
      });
    }
    if (current) {
      watchStartRef.current = { videoId: current.id, startedAt: now };
      if (!viewedIdsRef.current.has(current.id)) {
        viewedIdsRef.current.add(current.id);
        void tikoApi.viewVideo(current.id);
      }
    }
  }, [activeIndex, videos]);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: Array<{ index?: number | null }> }) => {
      if (viewableItems[0]?.index != null) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const viewabilityConfig = useRef({ itemVisiblePercentThreshold: 60 }).current;

  async function openAlgorithm() {
    setAlgoOpen(true);
    const data = (await tikoApi.getAlgorithm()) as AlgoState | null;
    if (data) setAlgo(data);
  }

  async function saveAlgo(nextMore: string[], nextLess: string[]) {
    const res = (await tikoApi.updateAlgorithm({
      moreTopics: nextMore,
      lessTopics: nextLess,
    })) as AlgoState | null;
    if (res) setAlgo(res);
  }

  async function resetAlgo() {
    const res = (await tikoApi.updateAlgorithm({ reset: true })) as AlgoState | null;
    if (res) setAlgo(res);
  }

  async function handleToggleLike(v: FeedVideo) {
    const res = (await tikoApi.likeVideo(v.id)) as { liked?: boolean; count?: number; like_count?: number };
    const nextCount = res.count ?? res.like_count;
    setVideos((prev) =>
      prev.map((item) =>
        item.id === v.id
          ? {
              ...item,
              liked_by_user: res.liked ? 1 : 0,
              like_count: nextCount ?? Math.max(0, item.like_count + (res.liked ? 1 : -1)),
            }
          : item,
      ),
    );
  }

  async function handleDoubleTapLike(v: FeedVideo) {
    if (v.liked_by_user) return;
    await handleToggleLike(v);
  }

  async function handleToggleSave(v: FeedVideo) {
    const res = (await tikoApi.saveVideo(v.id)) as { saved?: boolean; save_count?: number };
    setVideos((prev) =>
      prev.map((item) =>
        item.id === v.id
          ? {
              ...item,
              saved_by_user: res.saved ? 1 : 0,
              save_count: res.save_count ?? Math.max(0, item.save_count + (res.saved ? 1 : -1)),
            }
          : item,
      ),
    );
  }

  async function handleToggleFollow(v: FeedVideo) {
    const res = (await tikoApi.toggleFollow(v.creator_id)) as { following?: boolean };
    setVideos((prev) =>
      prev.map((item) =>
        item.creator_id === v.creator_id
          ? { ...item, is_following: res.following ? 1 : 0 }
          : item,
      ),
    );
  }

  async function openComments(v: FeedVideo) {
    setCommentVideo(v);
    setReplyTo(null);
    setCommentText("");
    setCommentsLoading(true);
    try {
      const list = await tikoApi.getComments(v.id);
      setComments(list);
      setCommentVideo((prev) =>
        prev && prev.id === v.id ? { ...prev, comment_count: list.length } : prev,
      );
      setVideos((prev) =>
        prev.map((item) =>
          item.id === v.id ? { ...item, comment_count: list.length } : item,
        ),
      );
    } finally {
      setCommentsLoading(false);
    }
  }

  async function sendComment() {
    if (!commentVideo || !commentText.trim()) return;
    const text = commentText.trim();
    const parentId = replyTo?.id || null;
    const videoId = commentVideo.id;
    setCommentText("");
    setReplyTo(null);
    const res = (await tikoApi.postComment(videoId, text, parentId)) as { error?: string };
    if (res?.error) {
      setCommentText(text);
      Alert.alert("Could not post comment", res.error);
      return;
    }
    const list = await tikoApi.getComments(videoId);
    setComments(list);
    setCommentVideo((prev) =>
      prev && prev.id === videoId ? { ...prev, comment_count: list.length } : prev,
    );
    setVideos((prev) =>
      prev.map((item) =>
        item.id === videoId ? { ...item, comment_count: list.length } : item,
      ),
    );
  }

  async function likeComment(c: CommentItem) {
    const res = (await tikoApi.toggleCommentLike(c.id)) as { liked?: boolean; count?: number; like_count?: number };
    const nextCount = res.count ?? res.like_count;
    setComments((prev) =>
      prev.map((item) =>
        item.id === c.id
          ? {
              ...item,
              liked_by_user: res.liked ? 1 : 0,
              like_count: nextCount ?? Math.max(0, (item.like_count || 0) + (res.liked ? 1 : -1)),
            }
          : item,
      ),
    );
  }

  const threaded = useMemo(() => {
    const parents = comments.filter((c) => !c.parent_id);
    const byParent = new Map<string, CommentItem[]>();
    for (const c of comments) {
      if (c.parent_id) {
        const arr = byParent.get(c.parent_id) ?? [];
        arr.push(c);
        byParent.set(c.parent_id, arr);
      }
    }
    return parents.map((p) => ({ comment: p, replies: byParent.get(p.id) ?? [] }));
  }, [comments]);

  const activeJob = jobs[0];

  return (
    <View style={styles.container}>
      <View
        style={styles.feedArea}
        onLayout={(e) => {
          const h = e.nativeEvent.layout.height;
          if (h > 100 && Math.abs(h - feedHeight) > 2) setFeedHeight(h);
        }}
      >
        {loading && videos.length === 0 ? (
          <View style={styles.center}>
            <ActivityIndicator color="#ffffff" size="large" />
          </View>
        ) : videos.length === 0 ? (
          <View style={styles.center}>
            <Ionicons name="videocam-outline" size={44} color="#52525b" />
            <Text style={styles.emptyTitle}>No posts yet</Text>
            <Pressable style={styles.emptyBtn} onPress={() => router.replace("/post")}>
              <Text style={styles.emptyBtnText}>Post the first video</Text>
            </Pressable>
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={videos}
            keyExtractor={(item) => item.id}
            pagingEnabled
            snapToInterval={feedHeight}
            snapToAlignment="start"
            decelerationRate="fast"
            showsVerticalScrollIndicator={false}
            contentInsetAdjustmentBehavior="never"
            automaticallyAdjustContentInsets={false}
            refreshing={refreshing}
            onRefresh={() => loadFeed(true)}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            getItemLayout={(_, index) => ({
              length: feedHeight,
              offset: feedHeight * index,
              index,
            })}
            renderItem={({ item, index }) => (
              <VideoSlide
                item={item}
                height={feedHeight}
                bottomInset={navOverlayOffset}
                isActive={isFocused && appActive && index === activeIndex && !commentVideo && !algoOpen}
                isOwn={item.creator_id === user?.userId}
                onToggleLike={handleToggleLike}
                onDoubleTapLike={handleDoubleTapLike}
                onToggleSave={handleToggleSave}
                onToggleFollow={handleToggleFollow}
                onOpenComments={openComments}
              />
            )}
          />
        )}

        {/* Top header overlays: Preferences left, Search right */}
        <View style={[styles.topBar, { top: Math.max(insets.top, 8) }]} pointerEvents="box-none">
          <Pressable style={styles.iconBtn} onPress={openAlgorithm}>
            <Ionicons name="options-outline" size={24} color="#ffffff" />
          </Pressable>
          <Pressable style={styles.iconBtn} onPress={() => router.push("/search")}>
            <Ionicons name="search" size={24} color="#ffffff" />
          </Pressable>
        </View>

        {/* Compact top-right upload progress card */}
        {activeJob ? (
          <Pressable
            style={[styles.uploadCard, { top: Math.max(insets.top, 8) + 46 }]}
            onPress={() => {
              if (activeJob.status === "error") dismissJob(activeJob.id);
            }}
          >
            <Text style={styles.uploadPct} numberOfLines={1}>
              {activeJob.status === "error"
                ? "Failed"
                : activeJob.status === "done"
                  ? "100%"
                  : `${activeJob.progress}%`}
            </Text>
            <View style={styles.uploadTrack}>
              <View
                style={[
                  styles.uploadFill,
                  {
                    width: `${activeJob.status === "error" ? 100 : activeJob.progress}%`,
                    backgroundColor: activeJob.status === "error" ? "#ef4444" : "#ffffff",
                  },
                ]}
              />
            </View>
          </Pressable>
        ) : null}
      </View>

      <TikoBottomNav overlay />

      {/* 80% Slide-down Algorithm Preferences Modal */}
      <Modal visible={algoOpen} transparent animationType="fade" onRequestClose={() => setAlgoOpen(false)}>
        <View style={styles.algoBackdrop}>
          <View style={[styles.algoSheet, { paddingTop: Math.max(insets.top, 16) }]}>
            <View style={styles.algoHeader}>
              <Pressable onPress={() => setAlgoOpen(false)} hitSlop={10}>
                <Ionicons name="chevron-up" size={26} color="#ffffff" />
              </Pressable>
              <Text style={styles.algoHeaderTitle}>Your algorithm</Text>
              <Pressable onPress={resetAlgo} hitSlop={10}>
                <Text style={styles.resetText}>Reset</Text>
              </Pressable>
            </View>

            <ScrollView contentContainerStyle={styles.algoScroll}>
              <Text style={styles.algoSummary}>{algo.summary}</Text>

              <Text style={styles.algoSection}>What you want to see more of</Text>
              <View style={styles.chipWrap}>
                {algo.moreTopics.map((t) => (
                  <Pressable
                    key={t}
                    style={styles.chipActive}
                    onPress={() =>
                      saveAlgo(
                        algo.moreTopics.filter((x) => x !== t),
                        algo.lessTopics,
                      )
                    }
                  >
                    <Text style={styles.chipActiveText}>{t} ×</Text>
                  </Pressable>
                ))}
                {algo.suggestions.map((t) => (
                  <Pressable
                    key={`sug_${t}`}
                    style={styles.chip}
                    onPress={() => saveAlgo([...algo.moreTopics, t], algo.lessTopics)}
                  >
                    <Text style={styles.chipText}>+ {t}</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.addRow}>
                <TextInput
                  style={styles.addInput}
                  placeholder="Add topic to see more..."
                  placeholderTextColor="#71717a"
                  value={newMore}
                  onChangeText={setNewMore}
                  onSubmitEditing={() => {
                    if (!newMore.trim()) return;
                    void saveAlgo([...algo.moreTopics, newMore.trim()], algo.lessTopics);
                    setNewMore("");
                  }}
                />
                <Pressable
                  style={styles.addBtn}
                  onPress={() => {
                    if (!newMore.trim()) return;
                    void saveAlgo([...algo.moreTopics, newMore.trim()], algo.lessTopics);
                    setNewMore("");
                  }}
                >
                  <Text style={styles.addBtnText}>Add</Text>
                </Pressable>
              </View>

              <Text style={[styles.algoSection, { marginTop: 20 }]}>What you want to see less of</Text>
              <View style={styles.chipWrap}>
                {algo.lessTopics.map((t) => (
                  <Pressable
                    key={t}
                    style={styles.chipLess}
                    onPress={() =>
                      saveAlgo(
                        algo.moreTopics,
                        algo.lessTopics.filter((x) => x !== t),
                      )
                    }
                  >
                    <Text style={styles.chipActiveText}>{t} ×</Text>
                  </Pressable>
                ))}
              </View>
              <View style={styles.addRow}>
                <TextInput
                  style={styles.addInput}
                  placeholder="Add topic to see less..."
                  placeholderTextColor="#71717a"
                  value={newLess}
                  onChangeText={setNewLess}
                  onSubmitEditing={() => {
                    if (!newLess.trim()) return;
                    void saveAlgo(algo.moreTopics, [...algo.lessTopics, newLess.trim()]);
                    setNewLess("");
                  }}
                />
                <Pressable
                  style={styles.addBtn}
                  onPress={() => {
                    if (!newLess.trim()) return;
                    void saveAlgo(algo.moreTopics, [...algo.lessTopics, newLess.trim()]);
                    setNewLess("");
                  }}
                >
                  <Text style={styles.addBtnText}>Add</Text>
                </Pressable>
              </View>
            </ScrollView>
          </View>
          <Pressable style={{ flex: 1 }} onPress={() => setAlgoOpen(false)} />
        </View>
      </Modal>

      {/* 80% / 20% Slide-up Comments Sheet */}
      <Modal
        visible={Boolean(commentVideo)}
        transparent
        animationType="slide"
        onRequestClose={() => setCommentVideo(null)}
      >
        <KeyboardAvoidingView
          style={styles.commentsBackdrop}
          behavior={Platform.OS === "ios" ? "padding" : undefined}
        >
          {/* Top 20% shows the video & closes sheet on tap */}
          <Pressable style={styles.commentsTopTap} onPress={() => setCommentVideo(null)} />

          <View style={[styles.commentsSheet, { paddingBottom: Math.max(insets.bottom, 10) }]}>
            <View style={styles.commentsHandle} />
            <View style={styles.commentsHeader}>
              <Text style={styles.commentsTitle}>
                {commentsLoading ? commentVideo?.comment_count || 0 : comments.length} Comments
              </Text>
              <Pressable onPress={() => setCommentVideo(null)} hitSlop={10}>
                <Ionicons name="close" size={22} color="#a1a1aa" />
              </Pressable>
            </View>

            <ScrollView style={styles.commentsList} contentContainerStyle={{ paddingBottom: 12 }}>
              {commentsLoading ? (
                <ActivityIndicator color="#ffffff" style={{ marginTop: 24 }} />
              ) : threaded.length === 0 ? (
                <Text style={styles.noComments}>Be the first to comment.</Text>
              ) : (
                threaded.map(({ comment, replies }) => (
                  <View key={comment.id} style={styles.commentGroup}>
                    <View style={styles.commentRow}>
                      <View style={styles.commentBody}>
                        <Text style={styles.commentAuthor}>@{comment.user_handle || "user"}</Text>
                        <Text style={styles.commentText}>{comment.text}</Text>
                        <Pressable onPress={() => setReplyTo(comment)}>
                          <Text style={styles.replyBtn}>Reply</Text>
                        </Pressable>
                      </View>
                      <Pressable style={styles.commentLikeBtn} onPress={() => likeComment(comment)}>
                        <Ionicons
                          name={comment.liked_by_user ? "heart" : "heart-outline"}
                          size={18}
                          color={comment.liked_by_user ? "#ef4444" : "#71717a"}
                        />
                        <Text style={styles.commentLikeCount}>{comment.like_count || 0}</Text>
                      </Pressable>
                    </View>
                    {replies.map((r) => (
                      <View key={r.id} style={styles.replyRow}>
                        <View style={styles.commentBody}>
                          <Text style={styles.commentAuthor}>@{r.user_handle || "user"}</Text>
                          <Text style={styles.commentText}>{r.text}</Text>
                        </View>
                        <Pressable style={styles.commentLikeBtn} onPress={() => likeComment(r)}>
                          <Ionicons
                            name={r.liked_by_user ? "heart" : "heart-outline"}
                            size={16}
                            color={r.liked_by_user ? "#ef4444" : "#71717a"}
                          />
                          <Text style={styles.commentLikeCount}>{r.like_count || 0}</Text>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ))
              )}
            </ScrollView>

            {replyTo ? (
              <View style={styles.replyBar}>
                <Text style={styles.replyBarText}>Replying to @{replyTo.user_handle}</Text>
                <Pressable onPress={() => setReplyTo(null)}>
                  <Ionicons name="close" size={16} color="#a1a1aa" />
                </Pressable>
              </View>
            ) : null}

            <View style={styles.commentComposer}>
              <TextInput
                style={styles.commentInput}
                placeholder={replyTo ? `Reply to @${replyTo.user_handle}...` : "Add a comment..."}
                placeholderTextColor="#71717a"
                value={commentText}
                onChangeText={setCommentText}
                returnKeyType="send"
                onSubmitEditing={sendComment}
              />
              <Pressable style={styles.sendBtn} onPress={sendComment}>
                <Ionicons name="arrow-up" size={20} color="#000000" />
              </Pressable>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  feedArea: { flex: 1, backgroundColor: "#000000" },
  slide: { width: "100%", backgroundColor: "#000000", justifyContent: "center" },
  media: { width: "100%", height: "100%" },
  pauseOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  pauseCircle: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: "rgba(0,0,0,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  heartBurst: {
    position: "absolute",
    top: "50%",
    left: "50%",
    marginTop: -55,
    marginLeft: -55,
    shadowColor: "#000000",
    shadowOpacity: 0.45,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  center: { flex: 1, alignItems: "center", justifyContent: "center", gap: 12 },
  emptyTitle: { color: "#a1a1aa", fontSize: 16, fontWeight: "600" },
  emptyBtn: { backgroundColor: "#ffffff", paddingHorizontal: 18, paddingVertical: 10, borderRadius: 999 },
  emptyBtnText: { color: "#000000", fontWeight: "700", fontSize: 14 },

  topBar: {
    position: "absolute",
    left: 14,
    right: 14,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    zIndex: 10,
  },
  iconBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "rgba(0,0,0,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  uploadCard: {
    position: "absolute",
    right: 14,
    width: 68,
    borderRadius: 10,
    backgroundColor: "rgba(24,24,27,0.92)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.2)",
    paddingHorizontal: 8,
    paddingVertical: 6,
    gap: 4,
    zIndex: 20,
  },
  uploadPct: { color: "#ffffff", fontSize: 11, fontWeight: "700", textAlign: "center" },
  uploadTrack: { height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,0.2)", overflow: "hidden" },
  uploadFill: { height: "100%" },

  metaCol: { position: "absolute", left: 14, right: 80, bottom: 20, gap: 6 },
  authorRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  metaAvatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.4)" },
  avatarFallback: { backgroundColor: "#27272a", alignItems: "center", justifyContent: "center" },
  avatarInitial: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  handleText: { color: "#ffffff", fontWeight: "700", fontSize: 15 },
  captionText: { color: "rgba(255,255,255,0.92)", fontSize: 14, lineHeight: 19 },

  actionsCol: { position: "absolute", right: 12, bottom: 22, alignItems: "center", gap: 16 },
  followBtn: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  actionBtn: { alignItems: "center", gap: 2 },
  actionCount: { color: "#ffffff", fontSize: 12, fontWeight: "600" },

  algoBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.45)" },
  algoSheet: {
    height: "80%",
    backgroundColor: "#09090b",
    borderBottomLeftRadius: 24,
    borderBottomRightRadius: 24,
    paddingHorizontal: 18,
    paddingBottom: 20,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.14)",
  },
  algoHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 14,
  },
  algoHeaderTitle: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
  resetText: { color: "#a1a1aa", fontSize: 14, fontWeight: "600" },
  algoScroll: { gap: 12, paddingBottom: 24 },
  algoSummary: { color: "#ffffff", fontSize: 22, fontWeight: "800", lineHeight: 28, marginBottom: 6 },
  algoSection: { color: "#a1a1aa", fontSize: 13, fontWeight: "700", textTransform: "uppercase", letterSpacing: 0.4 },
  chipWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: {
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.2)",
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  chipText: { color: "#e4e4e7", fontSize: 13, fontWeight: "600" },
  chipActive: { backgroundColor: "#ffffff", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipLess: { backgroundColor: "#3f3f46", borderRadius: 999, paddingHorizontal: 14, paddingVertical: 8 },
  chipActiveText: { color: "#000000", fontSize: 13, fontWeight: "700" },
  addRow: { flexDirection: "row", gap: 8, marginTop: 4 },
  addInput: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    backgroundColor: "#18181b",
    color: "#ffffff",
    paddingHorizontal: 12,
    fontSize: 14,
  },
  addBtn: {
    height: 42,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    paddingHorizontal: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { color: "#000000", fontWeight: "700", fontSize: 13 },

  commentsBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.35)" },
  commentsTopTap: { height: "20%" },
  commentsSheet: {
    height: "80%",
    backgroundColor: "#111114",
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    paddingHorizontal: 16,
    paddingTop: 10,
  },
  commentsHandle: {
    width: 38,
    height: 4,
    borderRadius: 2,
    backgroundColor: "#3f3f46",
    alignSelf: "center",
    marginBottom: 10,
  },
  commentsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 10,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  commentsTitle: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  commentsList: { flex: 1 },
  noComments: { color: "#71717a", textAlign: "center", marginTop: 32, fontSize: 14 },
  commentGroup: { paddingVertical: 10, gap: 8 },
  commentRow: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  replyRow: { flexDirection: "row", alignItems: "flex-start", gap: 10, marginLeft: 28 },
  commentBody: { flex: 1, gap: 2 },
  commentAuthor: { color: "#a1a1aa", fontSize: 12, fontWeight: "600" },
  commentText: { color: "#ffffff", fontSize: 14, lineHeight: 19 },
  replyBtn: { color: "#71717a", fontSize: 12, fontWeight: "600", marginTop: 2 },
  commentLikeBtn: { alignItems: "center", gap: 2, minWidth: 30 },
  commentLikeCount: { color: "#a1a1aa", fontSize: 11 },
  replyBar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    backgroundColor: "#18181b",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    marginBottom: 6,
  },
  replyBarText: { color: "#a1a1aa", fontSize: 12 },
  commentComposer: { flexDirection: "row", alignItems: "center", gap: 8, paddingTop: 6 },
  commentInput: {
    flex: 1,
    height: 44,
    borderRadius: 22,
    backgroundColor: "#1f1f23",
    color: "#ffffff",
    paddingHorizontal: 16,
    fontSize: 14,
  },
  sendBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
});
