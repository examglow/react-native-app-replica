import { Ionicons } from "@expo/vector-icons";
import { router, usePathname } from "expo-router";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { tikoApi } from "@/lib/tiko-api";
import { useTikoAuth } from "@/lib/tiko-auth";

const ITEMS = [
  { href: "/", label: "Home", icon: "home", iconOutline: "home-outline" },
  { href: "/search", label: "Discover", icon: "compass", iconOutline: "compass-outline" },
  { href: "/post", label: "Post", icon: "add", iconOutline: "add" },
  { href: "/notifications", label: "Inbox", icon: "notifications", iconOutline: "notifications-outline" },
  { href: "/account", label: "Me", icon: "person", iconOutline: "person-outline" },
] as const;

export function TikoBottomNav({ overlay = false }: { overlay?: boolean }) {
  const pathname = usePathname();
  const insets = useSafeAreaInsets();
  const { user } = useTikoAuth();
  const [unread, setUnread] = useState(0);

  useEffect(() => {
    if (!user) {
      setUnread(0);
      return;
    }
    tikoApi.getUnreadCount().then(setUnread).catch(() => {});
    const t = setInterval(() => {
      tikoApi.getUnreadCount().then(setUnread).catch(() => {});
    }, 25000);
    return () => clearInterval(t);
  }, [user?.userId]);

  return (
    <View
      style={[
        styles.bar,
        overlay && styles.barOverlay,
        { paddingBottom: Math.max(insets.bottom, 6) },
      ]}
    >
      {ITEMS.map((item) => {
        const active = pathname === item.href;
        return (
          <Pressable
            key={item.href}
            style={styles.item}
            onPress={() => router.replace(item.href)}
          >
            <View>
              <Ionicons
                name={(active ? item.icon : item.iconOutline) as keyof typeof Ionicons.glyphMap}
                size={item.href === "/post" ? 28 : 24}
                color={active ? "#ffffff" : "rgba(255,255,255,0.6)"}
              />
              {item.href === "/notifications" && unread > 0 ? (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>{unread > 99 ? "99+" : unread}</Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.label, active && styles.labelActive]}>{item.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    backgroundColor: "#000000",
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: "rgba(255,255,255,0.12)",
    paddingTop: 8,
  },
  barOverlay: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.45)",
    borderTopColor: "rgba(255,255,255,0.14)",
    zIndex: 30,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 2,
  },
  label: {
    fontSize: 10,
    color: "rgba(255,255,255,0.6)",
    fontWeight: "500",
  },
  labelActive: {
    color: "#ffffff",
  },
  badge: {
    position: "absolute",
    top: -4,
    right: -8,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  badgeText: {
    color: "#ffffff",
    fontSize: 9,
    fontWeight: "700",
  },
});
