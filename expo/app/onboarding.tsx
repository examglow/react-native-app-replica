import { Ionicons } from "@expo/vector-icons";
import { Image as ExpoImage } from "expo-image";
import { router } from "expo-router";
import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useTikoAuth } from "@/lib/tiko-auth";

const CATEGORIES = [
  { id: "horror", label: "Horror", img: "https://images.unsplash.com/photo-1535016120720-40c646be5580?w=300&q=70" },
  { id: "comedy", label: "Comedy", img: "https://images.unsplash.com/photo-1527224538127-2104bb71c51b?w=300&q=70" },
  { id: "romance", label: "Romance", img: "https://images.unsplash.com/photo-1518621736915-f3b1c41bfd00?w=300&q=70" },
  { id: "survival", label: "Survival", img: "https://images.unsplash.com/photo-1500534314209-a25ddb2bd429?w=300&q=70" },
  { id: "marriage", label: "Marriage", img: "https://images.unsplash.com/photo-1529636798458-92182e662485?w=300&q=70" },
  { id: "sci-fi", label: "Sci-Fi", img: "https://images.unsplash.com/photo-1446776811953-b23d57bd21aa?w=300&q=70" },
  { id: "action", label: "Action", img: "https://images.unsplash.com/photo-1536440136628-849c177e76a1?w=300&q=70" },
  { id: "documentary", label: "Documentary", img: "https://images.unsplash.com/photo-1492724441997-5dc865305da7?w=300&q=70" },
];

export default function OnboardingScreen() {
  const insets = useSafeAreaInsets();
  const { updateProfile } = useTikoAuth();
  const [selected, setSelected] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  function toggle(id: string) {
    setSelected((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }

  async function handleContinue() {
    if (selected.length === 0 || saving) return;
    setSaving(true);
    try {
      await updateProfile({ preferences: selected, onboarded: false });
      router.replace("/setup-profile");
    } finally {
      setSaving(false);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: Math.max(insets.top, 20) }]}>
      <View style={styles.header}>
        <Text style={styles.title}>What do you love?</Text>
        <Text style={styles.subtitle}>
          Pick your interests and we'll personalise your feed.
        </Text>
      </View>

      <ScrollView contentContainerStyle={styles.gridWrap} showsVerticalScrollIndicator={false}>
        <View style={styles.grid}>
          {CATEGORIES.map((cat) => {
            const isSelected = selected.includes(cat.id);
            return (
              <Pressable
                key={cat.id}
                style={[styles.card, isSelected && styles.cardSelected]}
                onPress={() => toggle(cat.id)}
              >
                <ExpoImage source={{ uri: cat.img }} style={StyleSheet.absoluteFill} contentFit="cover" />
                <View style={styles.scrim} />
                {isSelected ? (
                  <View style={styles.checkBadge}>
                    <Ionicons name="checkmark" size={16} color="#ffffff" />
                  </View>
                ) : null}
                <Text style={styles.cardLabel}>{cat.label}</Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
        <Pressable
          style={[styles.continueBtn, (selected.length === 0 || saving) && styles.disabled]}
          disabled={selected.length === 0 || saving}
          onPress={() => void handleContinue()}
        >
          <Text style={styles.continueText}>
            {selected.length > 0 ? `Continue (${selected.length} selected)` : "Continue"}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#000000" },
  header: { alignItems: "center", paddingHorizontal: 32, marginTop: 28, marginBottom: 24 },
  title: { color: "#ffffff", fontSize: 22, fontWeight: "700", textAlign: "center" },
  subtitle: { color: "#a1a1aa", fontSize: 13, textAlign: "center", marginTop: 8 },
  gridWrap: { paddingHorizontal: 20, paddingBottom: 120 },
  grid: { flexDirection: "row", flexWrap: "wrap", gap: 12, justifyContent: "space-between" },
  card: {
    width: "48%",
    height: 120,
    borderRadius: 16,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "transparent",
  },
  cardSelected: { borderColor: "#ef4444" },
  scrim: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.48)",
  },
  checkBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
  },
  cardLabel: { color: "#ffffff", fontSize: 15, fontWeight: "700" },
  footer: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: 20,
    paddingTop: 12,
    backgroundColor: "rgba(0,0,0,0.88)",
  },
  continueBtn: {
    height: 48,
    borderRadius: 12,
    backgroundColor: "#dc2626",
    alignItems: "center",
    justifyContent: "center",
  },
  disabled: { opacity: 0.5 },
  continueText: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
});
