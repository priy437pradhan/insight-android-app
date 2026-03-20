import { useRouter } from "expo-router";
import { useEffect, useRef } from "react";
import { Animated, Dimensions, Image, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { useAuth } from "../../context/AuthContext";

const BG_IMAGES = [
  { key: "0", uri: "https://picsum.photos/seed/hero0/400/300" },
  { key: "1", uri: "https://picsum.photos/seed/hero1/400/300" },
  { key: "2", uri: "https://picsum.photos/seed/hero2/400/300" },
  { key: "3", uri: "https://picsum.photos/seed/hero3/400/300" },
];

const { width: W, height: H } = Dimensions.get("window");

interface HeroSectionProps {
  onScrollToAIFilm?: () => void;
}

export default function HeroSection({ onScrollToAIFilm }: HeroSectionProps) {
  const router = useRouter();
  const { user } = useAuth();
  const isLoggedIn = !!user;

  const ring1 = useRef(new Animated.Value(1)).current;
  const ring2 = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    const pulse = (anim: Animated.Value, delay: number) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1.6, duration: 1800, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 1, duration: 0, useNativeDriver: true }),
        ])
      ).start();
    pulse(ring1, 0);
    pulse(ring2, 600);
  }, []);

  return (
    <View style={styles.section}>
      <View style={styles.bgGrid} pointerEvents="none">
        {BG_IMAGES.map((img) => (
          <Image key={img.key} source={{ uri: img.uri }} style={styles.bgTile} resizeMode="cover" />
        ))}
      </View>
      <View style={styles.overlay} pointerEvents="none" />

      <View style={styles.content}>
        <Text style={styles.titleInsight}>INSIGHT</Text>
        <Text style={styles.title2026}>2026</Text>
        <Text style={styles.subtitle}>Odisha{"'"}s 1st Creators Awards</Text>
        <Text style={styles.tagline}>The First-Ever Digital Creator Awards of Odisha</Text>
        <Text style={styles.description}>Celebrating being Odia in the Digital Age</Text>

        {!isLoggedIn && (
          <View style={styles.loginWrapper}>
            <TouchableOpacity
              onPress={() => router.push("/vote")}
              activeOpacity={0.85}
              style={styles.loginBtn}
            >
              <Text style={styles.loginBtnText}>🔐  Login to Vote  →</Text>
            </TouchableOpacity>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>No shortlist? No worries — 100% refund.</Text>
            </View>
          </View>
        )}

        <View style={styles.aiWrapper}>
          <Animated.View pointerEvents="none" style={[styles.ring, {
            transform: [{ scale: ring1 }],
            opacity: ring1.interpolate({ inputRange: [1, 1.6], outputRange: [0.7, 0] }),
          }]} />
          <Animated.View pointerEvents="none" style={[styles.ring, {
            transform: [{ scale: ring2 }],
            opacity: ring2.interpolate({ inputRange: [1, 1.6], outputRange: [0.5, 0] }),
          }]} />
          <TouchableOpacity
            onPress={() => onScrollToAIFilm ? onScrollToAIFilm() : router.push("/ai-shortfilms")}
            activeOpacity={0.85}
            style={styles.aiBtn}
          >
            <Text style={styles.aiBtnText}>🎬  Join AI Film Competition</Text>
          </TouchableOpacity>
          <BouncingArrows />
        </View>
      </View>
    </View>
  );
}

function BouncingArrows() {
  const a0 = useRef(new Animated.Value(0)).current;
  const a1 = useRef(new Animated.Value(0)).current;
  const a2 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    [a0, a1, a2].forEach((a, i) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(i * 180),
          Animated.timing(a, { toValue: 7, duration: 700, useNativeDriver: true }),
          Animated.timing(a, { toValue: 0, duration: 700, useNativeDriver: true }),
        ])
      ).start()
    );
  }, []);

  return (
    <View style={styles.arrowCol}>
      {[a0, a1, a2].map((a, i) => (
        <Animated.Text key={i} style={[styles.chevron, { transform: [{ translateY: a }], opacity: 1 - i * 0.28 }]}>
          ›
        </Animated.Text>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { minHeight: H * 0.85, backgroundColor: "#0b0b1e", overflow: "hidden", justifyContent: "center", alignItems: "center" },
  bgGrid: { ...StyleSheet.absoluteFillObject, flexDirection: "row", flexWrap: "wrap" },
  bgTile: { width: W / 2, height: H / 2, opacity: 0.2 },
  overlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.75)" },
  content: { paddingHorizontal: 24, paddingTop: 60, paddingBottom: 48, alignItems: "center", gap: 8 },
  titleInsight: { fontSize: 56, fontWeight: "900", color: "#f97316", textShadowColor: "rgba(249,115,22,0.8)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 20, letterSpacing: 4 },
  title2026: { fontSize: 52, fontWeight: "900", color: "#ffffff", textShadowColor: "rgba(0,0,0,0.6)", textShadowOffset: { width: 0, height: 4 }, textShadowRadius: 12, letterSpacing: 2, marginBottom: 8 },
  subtitle: { fontSize: 22, fontWeight: "700", color: "#ffffff", textAlign: "center" },
  tagline: { fontSize: 15, color: "#c4b5fd", textAlign: "center" },
  description: { fontSize: 14, color: "#9ca3af", textAlign: "center", marginBottom: 8 },
  loginWrapper: { alignItems: "center", gap: 12, marginVertical: 12 },
  loginBtn: { paddingVertical: 14, paddingHorizontal: 32, borderRadius: 999, backgroundColor: "#ea580c", borderWidth: 2, borderColor: "#fbbf24", shadowColor: "#f97316", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.8, shadowRadius: 20, elevation: 10 },
  loginBtnText: { color: "#fff", fontWeight: "800", fontSize: 16 },
  badge: { backgroundColor: "rgba(6,78,59,0.6)", borderWidth: 1, borderColor: "rgba(52,211,153,0.5)", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  badgeText: { color: "#6ee7b7", fontSize: 12, fontWeight: "600", textAlign: "center" },
  aiWrapper: { alignItems: "center", marginTop: 16, gap: 6 },
  ring: { position: "absolute", width: 220, height: 52, borderRadius: 999, borderWidth: 2, borderColor: "rgba(249,115,22,0.7)" },
  aiBtn: { paddingVertical: 14, paddingHorizontal: 28, borderRadius: 999, backgroundColor: "#f97316", shadowColor: "#f97316", shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.5, shadowRadius: 16, elevation: 8 },
  aiBtnText: { color: "#000", fontWeight: "800", fontSize: 15 },
  arrowCol: { alignItems: "center", marginTop: 4 },
  chevron: { fontSize: 18, color: "#f97316", transform: [{ rotate: "90deg" }], lineHeight: 14 },
});