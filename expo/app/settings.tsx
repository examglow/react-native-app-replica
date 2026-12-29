import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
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

import { API_BASE, resolveMediaUrl, tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";
import { registerForNativePush } from "@/lib/tiko-push";

type SubPage =
  | "main"
  | "account"
  | "password"
  | "activity"
  | "notifications"
  | "privacy"
  | "blocked"
  | "messages"
  | "comments"
  | "sharing"
  | "hidden-words"
  | "accessibility"
  | "language"
  | "switch"
  | "help";

type BlockedUser = {
  id: string;
  name: string;
  handle: string;
  avatar: string;
};

type ActivityStats = {
  videos_count?: number;
  followers_count?: number;
  following_count?: number;
  total_likes?: number;
  total_views?: number;
};

const LANGUAGES = ["English", "French", "Spanish", "Twi", "Arabic", "Portuguese"];

function Row({
  icon,
  label,
  desc,
  right,
  danger,
  onPress,
}: {
  icon: keyof typeof Ionicons.glyphMap;
  label: string;
  desc?: string;
  right?: React.ReactNode;
  danger?: boolean;
  onPress?: () => void;
}) {
  return (
    <Pressable style={styles.row} onPress={onPress}>
      <Ionicons name={icon} size={22} color={danger ? "#ef4444" : "#e4e4e7"} />
      <View style={styles.rowBody}>
        <Text style={[styles.rowText, danger && { color: "#ef4444" }]}>{label}</Text>
        {desc ? <Text style={styles.rowSub}>{desc}</Text> : null}
      </View>
      {right ?? <Ionicons name="chevron-forward" size={18} color="#52525b" />}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const insets = useSafeAreaInsets();
  const { user, savedAccounts, switchAccount, removeSavedAccount, updateProfile, signOut } =
    useTikoAuth();
  const [page, setPage] = useState<SubPage>("main");
  const [query, setQuery] = useState("");

  const savedSettings = (user?.settings ?? {}) as Record<string, unknown>;
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.isPrivate));
  const [hideLikeCounts, setHideLikeCounts] = useState(Boolean(savedSettings.hideLikeCounts));
  const [allowDms, setAllowDms] = useState(savedSettings.allowDms !== false);
  const [allowComments, setAllowComments] = useState(savedSettings.allowComments !== false);
  const [allowSharing, setAllowSharing] = useState(savedSettings.allowSharing !== false);
  const [captionsOn, setCaptionsOn] = useState(savedSettings.captions !== false);
  const [reducedMotion, setReducedMotion] = useState(Boolean(savedSettings.reducedMotion));
  const [notifLikes, setNotifLikes] = useState(savedSettings.notifLikes !== false);
  const [notifComments, setNotifComments] = useState(savedSettings.notifComments !== false);
  const [notifMessages, setNotifMessages] = useState(savedSettings.notifMessages !== false);
  const [notifFollows, setNotifFollows] = useState(savedSettings.notifFollows !== false);
  const [language, setLanguage] = useState(
    typeof savedSettings.language === "string" ? savedSettings.language : "English",
  );
  const [hiddenWords, setHiddenWords] = useState<string[]>(
    Array.isArray(savedSettings.hiddenWords) ? (savedSettings.hiddenWords as string[]) : [],
  );
  const [newWord, setNewWord] = useState("");
  const [pushStatus, setPushStatus] = useState("Tap to enable");

  // Sub-page data
  const [activity, setActivity] = useState<ActivityStats>({});
  const [blocked, setBlocked] = useState<BlockedUser[]>([]);
  const [loadingSub, setLoadingSub] = useState(false);

  // Password form
  const [currentPw, setCurrentPw] = useState("");
  const [newPw, setNewPw] = useState("");
  const [confirmPw, setConfirmPw] = useState("");
  const [savingPw, setSavingPw] = useState(false);

  const patchSettings = useCallback(
    async (patch: Record<string, unknown>) => {
      const next = { ...(user?.settings ?? {}), ...patch };
      await updateProfile({ settings: next });
    },
    [user?.settings, updateProfile],
  );

  useEffect(() => {
    if (page === "activity") {
      setLoadingSub(true);
      tikoApi
        .getMe()
        .then((d) => {
          if (d) setActivity(d as ActivityStats);
        })
        .finally(() => setLoadingSub(false));
    } else if (page === "blocked") {
      setLoadingSub(true);
      tikoApi
        .getBlocks()
        .then((rows) => setBlocked(rows as BlockedUser[]))
        .finally(() => setLoadingSub(false));
    }
  }, [page]);

  async function handleEnablePush() {
    const token = await registerForNativePush();
    setPushStatus(token ? "Enabled" : "Allow in iPhone Settings");
  }

  async function handleSavePassword() {
    if (newPw.length < 6) {
      Alert.alert("Password too short", "Password must be at least 6 characters.");
      return;
    }
    if (newPw !== confirmPw) {
      Alert.alert("Mismatch", "Passwords do not match.");
      return;
    }
    setSavingPw(true);
    try {
      const res = (await tikoApi.changePassword(currentPw, newPw)) as { ok?: boolean; error?: string };
      if (res?.ok) {
        await updateProfile({ hasPassword: true });
        setCurrentPw("");
        setNewPw("");
        setConfirmPw("");
        Alert.alert("Saved", "Your password has been updated.");
        setPage("account");
      } else {
        Alert.alert("Could not update", res?.error || "Try again.");
      }
    } finally {
      setSavingPw(false);
    }
  }

  function handleLogout() {
    Alert.alert("Log out of Tiko?", "You can sign back in anytime.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log out",
        style: "destructive",
        onPress: async () => {
          await signOut();
          router.replace("/signup");
        },
      },
    ]);
  }

  function handleDeleteAccount() {
    Alert.alert(
      "Delete account permanently?",
      "All your posts, comments, and messages will be permanently removed.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            await tikoApi.deleteMe();
            await signOut();
            router.replace("/signup");
          },
        },
      ],
    );
  }

  const matches = (...labels: string[]) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return labels.some((l) => l.toLowerCase().includes(q));
  };

  const titleMap: Record<SubPage, string> = {
    main: "Settings and privacy",
    account: "Tiko Account",
    password: "Password",
    activity: "Your activity",
    notifications: "Notifications",
    privacy: "Profile privacy",
    blocked: "Blocked accounts",
    messages: "Messages and replies",
    comments: "Comments",
    sharing: "Sharing and reuse",
    "hidden-words": "Hidden Words",
    accessibility: "Accessibility",
    language: "Language",
    switch: "Switch account",
    help: "Help Center",
  };

  const goBack = () => {
    if (page === "password") setPage("account");
    else if (page !== "main") setPage("main");
    else router.back();
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { paddingTop: Math.max(insets.top, 8) }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <View style={styles.header}>
        <Pressable onPress={goBack} hitSlop={10}>
          <Ionicons name="chevron-back" size={26} color="#ffffff" />
        </Pressable>
        <Text style={styles.title}>{titleMap[page]}</Text>
        <View style={{ width: 26 }} />
      </View>

      {page === "main" ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <View style={styles.searchBar}>
            <Ionicons name="search" size={16} color="#71717a" />
            <TextInput
              style={styles.searchInput}
              placeholder="Search"
              placeholderTextColor="#71717a"
              value={query}
              onChangeText={setQuery}
            />
            {query ? (
              <Pressable onPress={() => setQuery("")}>
                <Ionicons name="close-circle" size={16} color="#71717a" />
              </Pressable>
            ) : null}
          </View>

          {matches("Tiko Account", "Password", "security", "personal details") ? (
            <>
              <Text style={styles.groupLabel}>Your account</Text>
              <Row
                icon="person-circle-outline"
                label="Tiko Account"
                desc="Password, security, personal details"
                onPress={() => setPage("account")}
              />
            </>
          ) : null}

          {matches("Edit profile", "Your activity", "Notifications") ? (
            <>
              <Text style={styles.groupLabel}>How you use Tiko</Text>
              {matches("Edit profile") ? (
                <Row
                  icon="person-outline"
                  label="Edit profile"
                  desc="Change name, bio, photo & banner"
                  onPress={() => router.replace("/account?edit=1")}
                />
              ) : null}
              {matches("Your activity") ? (
                <Row
                  icon="pulse-outline"
                  label="Your activity"
                  onPress={() => setPage("activity")}
                />
              ) : null}
              {matches("Notifications") ? (
                <Row
                  icon="notifications-outline"
                  label="Notifications"
                  onPress={() => setPage("notifications")}
                />
              ) : null}
            </>
          ) : null}

          {matches("Profile privacy", "Blocked") ? (
            <>
              <Text style={styles.groupLabel}>Who can see your content</Text>
              {matches("Profile privacy") ? (
                <Row
                  icon="lock-closed-outline"
                  label="Profile privacy"
                  right={
                    <View style={styles.rightMeta}>
                      <Text style={styles.metaText}>{isPrivate ? "Private" : "Public"}</Text>
                      <Ionicons name="chevron-forward" size={18} color="#52525b" />
                    </View>
                  }
                  onPress={() => setPage("privacy")}
                />
              ) : null}
              {matches("Blocked") ? (
                <Row icon="ban-outline" label="Blocked" onPress={() => setPage("blocked")} />
              ) : null}
            </>
          ) : null}

          {matches("Messages and replies", "Comments", "Sharing and reuse", "Hidden Words") ? (
            <>
              <Text style={styles.groupLabel}>How others can interact with you</Text>
              {matches("Messages and replies") ? (
                <Row
                  icon="paper-plane-outline"
                  label="Messages and replies"
                  onPress={() => setPage("messages")}
                />
              ) : null}
              {matches("Comments") ? (
                <Row
                  icon="chatbubble-outline"
                  label="Comments"
                  onPress={() => setPage("comments")}
                />
              ) : null}
              {matches("Sharing and reuse") ? (
                <Row
                  icon="repeat-outline"
                  label="Sharing and reuse"
                  onPress={() => setPage("sharing")}
                />
              ) : null}
              {matches("Hidden Words") ? (
                <Row
                  icon="eye-off-outline"
                  label="Hidden Words"
                  onPress={() => setPage("hidden-words")}
                />
              ) : null}
            </>
          ) : null}

          {matches("Content preferences", "algorithm", "Hide like counts") ? (
            <>
              <Text style={styles.groupLabel}>What you see</Text>
              {matches("Content preferences", "algorithm") ? (
                <Row
                  icon="options-outline"
                  label="Content preferences"
                  desc="Manage your algorithm and topics"
                  onPress={() => router.replace("/?algo=1")}
                />
              ) : null}
              {matches("Hide like counts") ? (
                <Row
                  icon="heart-dislike-outline"
                  label="Hide like counts"
                  right={
                    <Switch
                      value={hideLikeCounts}
                      onValueChange={(v) => {
                        setHideLikeCounts(v);
                        void patchSettings({ hideLikeCounts: v });
                      }}
                      trackColor={{ false: "#27272a", true: "#ef4444" }}
                      thumbColor="#ffffff"
                    />
                  }
                />
              ) : null}
            </>
          ) : null}

          {matches("Accessibility", "Language") ? (
            <>
              <Text style={styles.groupLabel}>Your app and media</Text>
              {matches("Accessibility") ? (
                <Row
                  icon="accessibility-outline"
                  label="Accessibility"
                  onPress={() => setPage("accessibility")}
                />
              ) : null}
              {matches("Language") ? (
                <Row
                  icon="globe-outline"
                  label="Language"
                  right={
                    <View style={styles.rightMeta}>
                      <Text style={styles.metaText}>{language}</Text>
                      <Ionicons name="chevron-forward" size={18} color="#52525b" />
                    </View>
                  }
                  onPress={() => setPage("language")}
                />
              ) : null}
            </>
          ) : null}

          <Text style={styles.groupLabel}>More info and support</Text>
          {matches("Help Center") ? (
            <Row
              icon="help-circle-outline"
              label="Help Center"
              onPress={() => setPage("help")}
            />
          ) : null}
          {matches("Terms and policies") ? (
            <Row
              icon="document-text-outline"
              label="Terms of Service"
              onPress={() => void WebBrowser.openBrowserAsync(`${API_BASE}/terms`)}
            />
          ) : null}
          {matches("Privacy Policy") ? (
            <Row
              icon="shield-checkmark-outline"
              label="Privacy Policy"
              onPress={() => void WebBrowser.openBrowserAsync(`${API_BASE}/privacy`)}
            />
          ) : null}
          {matches("Switch account", "accounts") ? (
            <Row
              icon="people-outline"
              label="Switch account"
              desc={savedAccounts.length > 1 ? `${savedAccounts.length} accounts` : `@${user?.handle || "user"}`}
              onPress={() => setPage("switch")}
            />
          ) : null}
          <Row
            icon="log-out-outline"
            label="Log out"
            danger
            right={<View />}
            onPress={handleLogout}
          />
        </ScrollView>
      ) : page === "account" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.infoCard}>
            <Text style={styles.infoLabel}>Email</Text>
            <Text style={styles.infoValue}>{user?.email || "Not set"}</Text>
            <Text style={[styles.infoLabel, { marginTop: 12 }]}>Username</Text>
            <Text style={styles.infoValue}>@{user?.handle || "user"}</Text>
          </View>
          <Row
            icon="key-outline"
            label={user?.hasPassword ? "Change password" : "Set a password"}
            onPress={() => setPage("password")}
          />
          <Row
            icon="trash-outline"
            label="Delete account"
            danger
            right={<View />}
            onPress={handleDeleteAccount}
          />
        </ScrollView>
      ) : page === "password" ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          {user?.hasPassword ? (
            <TextInput
              style={styles.input}
              placeholder="Current password"
              placeholderTextColor="#71717a"
              secureTextEntry
              value={currentPw}
              onChangeText={setCurrentPw}
            />
          ) : null}
          <TextInput
            style={styles.input}
            placeholder="New password (min 6 characters)"
            placeholderTextColor="#71717a"
            secureTextEntry
            value={newPw}
            onChangeText={setNewPw}
          />
          <TextInput
            style={styles.input}
            placeholder="Confirm new password"
            placeholderTextColor="#71717a"
            secureTextEntry
            value={confirmPw}
            onChangeText={setConfirmPw}
          />
          <Pressable style={styles.primaryBtn} onPress={() => void handleSavePassword()} disabled={savingPw}>
            <Text style={styles.primaryBtnText}>{savingPw ? "Saving..." : "Save password"}</Text>
          </Pressable>
        </ScrollView>
      ) : page === "activity" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {loadingSub ? (
            <ActivityIndicator color="#ffffff" style={{ marginTop: 28 }} />
          ) : (
            <View style={styles.statsGrid}>
              <View style={styles.statCard}>
                <Text style={styles.statBig}>{activity.videos_count ?? 0}</Text>
                <Text style={styles.statCap}>Posts</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statBig}>{activity.total_views ?? 0}</Text>
                <Text style={styles.statCap}>Views</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statBig}>{activity.total_likes ?? 0}</Text>
                <Text style={styles.statCap}>Likes</Text>
              </View>
              <View style={styles.statCard}>
                <Text style={styles.statBig}>{activity.followers_count ?? 0}</Text>
                <Text style={styles.statCap}>Followers</Text>
              </View>
            </View>
          )}
        </ScrollView>
      ) : page === "notifications" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Row
            icon="notifications-outline"
            label="Push notifications"
            desc={pushStatus}
            onPress={() => void handleEnablePush()}
          />
          <Row
            icon="heart-outline"
            label="Likes"
            right={
              <Switch
                value={notifLikes}
                onValueChange={(v) => {
                  setNotifLikes(v);
                  void patchSettings({ notifLikes: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
          <Row
            icon="chatbubble-outline"
            label="Comments & replies"
            right={
              <Switch
                value={notifComments}
                onValueChange={(v) => {
                  setNotifComments(v);
                  void patchSettings({ notifComments: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
          <Row
            icon="paper-plane-outline"
            label="Messages"
            right={
              <Switch
                value={notifMessages}
                onValueChange={(v) => {
                  setNotifMessages(v);
                  void patchSettings({ notifMessages: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
          <Row
            icon="person-add-outline"
            label="New followers"
            right={
              <Switch
                value={notifFollows}
                onValueChange={(v) => {
                  setNotifFollows(v);
                  void patchSettings({ notifFollows: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
        </ScrollView>
      ) : page === "privacy" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Row
            icon="lock-closed-outline"
            label="Private account"
            desc="Only approved followers can view your posts"
            right={
              <Switch
                value={isPrivate}
                onValueChange={(v) => {
                  setIsPrivate(v);
                  void updateProfile({ isPrivate: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
        </ScrollView>
      ) : page === "blocked" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {loadingSub ? (
            <ActivityIndicator color="#ffffff" style={{ marginTop: 28 }} />
          ) : blocked.length === 0 ? (
            <Text style={styles.emptyNote}>You haven't blocked anyone.</Text>
          ) : (
            blocked.map((b) => {
              const av = resolveMediaUrl(b.avatar);
              return (
                <View key={b.id} style={styles.row}>
                  {av ? (
                    <Image source={{ uri: av }} style={styles.blockAvatar} />
                  ) : (
                    <View style={[styles.blockAvatar, styles.blockAvatarFb]}>
                      <Text style={{ color: "#fff", fontWeight: "700" }}>
                        {(b.name || b.handle || "U").slice(0, 1).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View style={styles.rowBody}>
                    <Text style={styles.rowText}>{b.name || b.handle}</Text>
                    <Text style={styles.rowSub}>@{b.handle}</Text>
                  </View>
                  <Pressable
                    style={styles.unblockBtn}
                    onPress={async () => {
                      await tikoApi.toggleBlock(b.id, "unblock");
                      setBlocked((prev) => prev.filter((x) => x.id !== b.id));
                    }}
                  >
                    <Text style={styles.unblockText}>Unblock</Text>
                  </Pressable>
                </View>
              );
            })
          )}
        </ScrollView>
      ) : page === "messages" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Row
            icon="paper-plane-outline"
            label="Allow direct messages"
            desc="Let others send you messages from your profile"
            right={
              <Switch
                value={allowDms}
                onValueChange={(v) => {
                  setAllowDms(v);
                  void patchSettings({ allowDms: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
        </ScrollView>
      ) : page === "comments" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Row
            icon="chatbubble-outline"
            label="Allow comments by default"
            desc="Applies to new videos you post"
            right={
              <Switch
                value={allowComments}
                onValueChange={(v) => {
                  setAllowComments(v);
                  void patchSettings({ allowComments: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
        </ScrollView>
      ) : page === "sharing" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Row
            icon="repeat-outline"
            label="Allow sharing"
            desc="Let viewers share links to your posts"
            right={
              <Switch
                value={allowSharing}
                onValueChange={(v) => {
                  setAllowSharing(v);
                  void patchSettings({ allowSharing: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
        </ScrollView>
      ) : page === "hidden-words" ? (
        <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
          <Text style={styles.emptyNote}>
            Hide comments containing any of these words.
          </Text>
          <View style={styles.addRow}>
            <TextInput
              style={[styles.input, { flex: 1 }]}
              placeholder="Add a word..."
              placeholderTextColor="#71717a"
              value={newWord}
              onChangeText={setNewWord}
            />
            <Pressable
              style={styles.addBtn}
              onPress={() => {
                const clean = newWord.trim().toLowerCase();
                if (!clean || hiddenWords.includes(clean)) return;
                const next = [...hiddenWords, clean];
                setHiddenWords(next);
                setNewWord("");
                void patchSettings({ hiddenWords: next });
              }}
            >
              <Text style={styles.addBtnText}>Add</Text>
            </Pressable>
          </View>
          <View style={styles.wordWrap}>
            {hiddenWords.map((w) => (
              <Pressable
                key={w}
                style={styles.wordChip}
                onPress={() => {
                  const next = hiddenWords.filter((x) => x !== w);
                  setHiddenWords(next);
                  void patchSettings({ hiddenWords: next });
                }}
              >
                <Text style={styles.wordText}>{w} ×</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      ) : page === "accessibility" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Row
            icon="text-outline"
            label="Show captions"
            right={
              <Switch
                value={captionsOn}
                onValueChange={(v) => {
                  setCaptionsOn(v);
                  void patchSettings({ captions: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
          <Row
            icon="flash-off-outline"
            label="Reduce motion"
            right={
              <Switch
                value={reducedMotion}
                onValueChange={(v) => {
                  setReducedMotion(v);
                  void patchSettings({ reducedMotion: v });
                }}
                trackColor={{ false: "#27272a", true: "#ef4444" }}
                thumbColor="#ffffff"
              />
            }
          />
        </ScrollView>
      ) : page === "language" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {LANGUAGES.map((lang) => (
            <Pressable
              key={lang}
              style={styles.row}
              onPress={() => {
                setLanguage(lang);
                void patchSettings({ language: lang });
              }}
            >
              <Text style={styles.rowText}>{lang}</Text>
              {language === lang ? <Ionicons name="checkmark" size={20} color="#ef4444" /> : null}
            </Pressable>
          ))}
        </ScrollView>
      ) : page === "switch" ? (
        <ScrollView contentContainerStyle={styles.scroll}>
          {savedAccounts.map((acc) => {
            const active = acc.userId === user?.userId;
            const av = resolveMediaUrl(acc.avatar);
            return (
              <Pressable
                key={acc.userId}
                style={styles.row}
                onPress={async () => {
                  if (active) return;
                  await switchAccount(acc.userId);
                  router.replace("/");
                }}
              >
                {av ? (
                  <Image source={{ uri: av }} style={styles.blockAvatar} />
                ) : (
                  <View style={[styles.blockAvatar, styles.blockAvatarFb]}>
                    <Text style={{ color: "#fff", fontWeight: "700" }}>
                      {(acc.name || acc.handle || "U").slice(0, 1).toUpperCase()}
                    </Text>
                  </View>
                )}
                <View style={styles.rowBody}>
                  <Text style={styles.rowText}>{acc.name || acc.handle}</Text>
                  <Text style={styles.rowSub}>@{acc.handle}</Text>
                </View>
                {active ? (
                  <Ionicons name="checkmark-circle" size={22} color="#22c55e" />
                ) : (
                  <Pressable
                    hitSlop={10}
                    onPress={() => void removeSavedAccount(acc.userId)}
                  >
                    <Ionicons name="close-circle-outline" size={20} color="#71717a" />
                  </Pressable>
                )}
              </Pressable>
            );
          })}

          <Pressable
            style={[styles.primaryBtn, { marginTop: 16 }]}
            onPress={() => router.push("/signin?add=1")}
          >
            <Text style={styles.primaryBtnText}>+ Add account</Text>
          </Pressable>
        </ScrollView>
      ) : (
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.emptyNote}>
            Need help with Tiko? Visit our support pages or review how your data is protected.
          </Text>
          <Row
            icon="document-text-outline"
            label="Terms of Service"
            onPress={() => void WebBrowser.openBrowserAsync(`${API_BASE}/terms`)}
          />
          <Row
            icon="shield-checkmark-outline"
            label="Privacy Policy"
            onPress={() => void WebBrowser.openBrowserAsync(`${API_BASE}/privacy`)}
          />
        </ScrollView>
      )}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 14,
    paddingBottom: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: "rgba(255,255,255,0.1)",
  },
  title: { color: "#ffffff", fontSize: 17, fontWeight: "700" },
  scroll: { padding: 16, gap: 6, paddingBottom: 40 },
  searchBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#18181b",
    borderRadius: 999,
    paddingHorizontal: 14,
    height: 40,
    marginBottom: 8,
  },
  searchInput: { flex: 1, color: "#ffffff", fontSize: 15 },
  groupLabel: {
    color: "#71717a",
    fontSize: 12,
    fontWeight: "700",
    marginTop: 14,
    marginBottom: 4,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 13 },
  rowBody: { flex: 1 },
  rowText: { color: "#ffffff", fontSize: 15, fontWeight: "500" },
  rowSub: { color: "#71717a", fontSize: 12, marginTop: 2 },
  rightMeta: { flexDirection: "row", alignItems: "center", gap: 4 },
  metaText: { color: "#71717a", fontSize: 13 },
  infoCard: {
    backgroundColor: "#18181b",
    borderRadius: 14,
    padding: 16,
    marginBottom: 12,
  },
  infoLabel: { color: "#71717a", fontSize: 12, fontWeight: "600" },
  infoValue: { color: "#ffffff", fontSize: 15, fontWeight: "600", marginTop: 2 },
  input: {
    height: 46,
    borderRadius: 12,
    backgroundColor: "#18181b",
    color: "#ffffff",
    paddingHorizontal: 14,
    fontSize: 15,
    marginBottom: 10,
  },
  primaryBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  primaryBtnText: { color: "#000000", fontSize: 15, fontWeight: "700" },
  statsGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  statCard: {
    width: "48%",
    backgroundColor: "#18181b",
    borderRadius: 14,
    padding: 16,
    gap: 4,
  },
  statBig: { color: "#ffffff", fontSize: 24, fontWeight: "800" },
  statCap: { color: "#a1a1aa", fontSize: 13 },
  emptyNote: { color: "#a1a1aa", fontSize: 14, lineHeight: 20, marginBottom: 12 },
  blockAvatar: { width: 40, height: 40, borderRadius: 20 },
  blockAvatarFb: { backgroundColor: "#27272a", alignItems: "center", justifyContent: "center" },
  unblockBtn: {
    backgroundColor: "#27272a",
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 999,
  },
  unblockText: { color: "#ffffff", fontSize: 13, fontWeight: "600" },
  addRow: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  addBtn: {
    height: 46,
    paddingHorizontal: 18,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    alignItems: "center",
    justifyContent: "center",
  },
  addBtnText: { color: "#000000", fontSize: 14, fontWeight: "700" },
  wordWrap: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  wordChip: { backgroundColor: "#27272a", borderRadius: 999, paddingHorizontal: 12, paddingVertical: 6 },
  wordText: { color: "#ffffff", fontSize: 13 },
});
