import { useEffect, useRef, useState } from "react";
import { Dimensions, Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import { categoryService } from "../../service/categoryService";

interface Category {
  id: number;
  category_name: string;
  summary?: string;
  category_image?: string;
}

const { width: SCREEN_W } = Dimensions.get("window");
const CARD_W = SCREEN_W - 80;
const CARD_GAP = 16;
const SNAP_INTERVAL = CARD_W + CARD_GAP;
const CARD_H = 320;
const CDN = process.env.EXPO_PUBLIC_CDN_URL ?? "";

export default function CategoriesSlider() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading]       = useState(true);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const isAutoScrolling = useRef(false);

  useEffect(() => {
    categoryService.getAll()
      .then(setCategories)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const scrollTo = (index: number) => {
    isAutoScrolling.current = true;
    scrollRef.current?.scrollTo({ x: index * SNAP_INTERVAL, animated: true });
    setActiveIndex(index);
    setTimeout(() => { isAutoScrolling.current = false; }, 800);
  };

  const startTimer = (len: number) => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setActiveIndex((prev) => { const next = (prev + 1) % len; scrollTo(next); return next; });
    }, 3800);
  };

  useEffect(() => {
    if (categories.length === 0) return;
    startTimer(categories.length);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [categories.length]);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isAutoScrolling.current) return;
    const index = Math.round(e.nativeEvent.contentOffset.x / SNAP_INTERVAL);
    setActiveIndex(index);
    startTimer(categories.length);
  };

  const goTo = (index: number) => { startTimer(categories.length); scrollTo(index); };

  return (
    <View style={styles.section}>
      <View style={styles.blobLeft} />
      <View style={styles.blobRight} />

      <View style={styles.header}>
        <Text style={styles.eyebrow}>INSIGHT Creators Awards 2026</Text>
        <Text style={styles.heading}>Award <Text style={styles.headingAccent}>Categories</Text></Text>
        {!loading && <Text style={styles.count}>{categories.length} categories celebrating digital excellence</Text>}
      </View>

      {loading ? (
        <View style={styles.loadingRow}>
          {[...Array(2)].map((_, i) => <SkeletonCard key={i} />)}
        </View>
      ) : (
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled={false}
          snapToInterval={SNAP_INTERVAL}
          snapToAlignment="start"
          decelerationRate="fast"
          showsHorizontalScrollIndicator={false}
          scrollEventThrottle={16}
          onMomentumScrollEnd={onMomentumScrollEnd}
          contentContainerStyle={styles.listContent}
          directionalLockEnabled
        >
          {categories.map((cat, index) => {
            const isActive = index === activeIndex;
            const bgUri = cat.category_image ? `${CDN}/${cat.category_image}` : null;
            return (
              <View key={String(cat.id)} style={[styles.card, isActive && styles.cardActive]}>
                {bgUri && <Image source={{ uri: bgUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />}
                <View style={styles.cardOverlay} />
                {isActive && <View style={styles.activeBar} />}
                <Text style={styles.cardNum}>{String(index + 1).padStart(2, "0")}</Text>
                <View style={styles.cardContent}>
                  <Text style={styles.cardTitle}>{cat.category_name}</Text>
                  <Text style={styles.cardSummary} numberOfLines={3}>
                    {cat.summary ?? "Celebrating excellence in this category"}
                  </Text>
                </View>
              </View>
            );
          })}
        </ScrollView>
      )}

      <View style={styles.dotsRow}>
        <TouchableOpacity onPress={() => goTo(Math.max(0, activeIndex - 1))} disabled={activeIndex === 0} style={[styles.arrowBtn, activeIndex === 0 && styles.arrowDisabled]}>
          <Text style={styles.arrowText}>‹</Text>
        </TouchableOpacity>
        {categories.map((_, i) => (
          <TouchableOpacity key={i} onPress={() => goTo(i)}>
            <View style={[styles.dot, i === activeIndex ? styles.dotActive : styles.dotInactive]} />
          </TouchableOpacity>
        ))}
        <TouchableOpacity onPress={() => goTo(Math.min(categories.length - 1, activeIndex + 1))} disabled={activeIndex === categories.length - 1} style={[styles.arrowBtn, activeIndex === categories.length - 1 && styles.arrowDisabled]}>
          <Text style={styles.arrowText}>›</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.footerTagWrapper}>
        <View style={styles.footerTag}>
          <Text style={styles.footerTagText}>Each category celebrates Odisha{"'"}s unique digital voices</Text>
        </View>
      </View>
    </View>
  );
}

function SkeletonCard() {
  return (
    <View style={[styles.card, styles.skeleton]}>
      <View style={styles.skeletonTitle} />
      <View style={styles.skeletonLine} />
      <View style={styles.skeletonLineShort} />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingTop: 48, paddingBottom: 40, backgroundColor: "#0a0a0a", overflow: "hidden" },
  blobLeft: { position: "absolute", top: 0, left: "20%", width: 300, height: 300, borderRadius: 150, backgroundColor: "rgba(249,115,22,0.07)" },
  blobRight: { position: "absolute", bottom: 0, right: "15%", width: 240, height: 240, borderRadius: 120, backgroundColor: "rgba(234,179,8,0.05)" },
  header: { paddingHorizontal: 24, marginBottom: 20, gap: 4 },
  eyebrow: { color: "#fb923c", fontSize: 11, letterSpacing: 4, fontWeight: "600", textTransform: "uppercase", marginBottom: 4 },
  heading: { fontSize: 30, fontWeight: "800", color: "#ffffff" },
  headingAccent: { color: "#f97316" },
  count: { color: "#6b7280", fontSize: 13, marginTop: 4 },
  listContent: { paddingHorizontal: 24, gap: CARD_GAP },
  loadingRow: { flexDirection: "row", paddingHorizontal: 24, gap: CARD_GAP },
  card: { width: CARD_W, height: CARD_H, borderRadius: 20, overflow: "hidden", backgroundColor: "#1a1a1a", borderWidth: 1, borderColor: "rgba(255,255,255,0.08)", justifyContent: "flex-end" },
  cardActive: { borderColor: "rgba(249,115,22,0.35)", shadowColor: "#f97316", shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.18, shadowRadius: 20, elevation: 10 },
  cardOverlay: { ...StyleSheet.absoluteFillObject, backgroundColor: "rgba(0,0,0,0.6)" },
  activeBar: { position: "absolute", top: 0, left: 0, right: 0, height: 2, backgroundColor: "#f97316" },
  cardNum: { position: "absolute", top: 14, right: 14, color: "rgba(249,115,22,0.7)", fontSize: 10, fontWeight: "700", letterSpacing: 3 },
  cardContent: { padding: 20, gap: 6 },
  cardTitle: { color: "#ffffff", fontSize: 17, fontWeight: "700", lineHeight: 24 },
  cardSummary: { color: "#9ca3af", fontSize: 13, lineHeight: 20 },
  dotsRow: { flexDirection: "row", alignItems: "center", justifyContent: "center", marginTop: 20, gap: 6 },
  dot: { height: 6, borderRadius: 3 },
  dotActive: { width: 20, backgroundColor: "#f97316" },
  dotInactive: { width: 6, backgroundColor: "rgba(255,255,255,0.2)" },
  arrowBtn: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", alignItems: "center", justifyContent: "center" },
  arrowDisabled: { opacity: 0.25 },
  arrowText: { color: "#ffffff", fontSize: 20, lineHeight: 22 },
  footerTagWrapper: { alignItems: "center", marginTop: 28 },
  footerTag: { backgroundColor: "#f97316", borderRadius: 999, paddingHorizontal: 20, paddingVertical: 10 },
  footerTagText: { color: "#000000", fontWeight: "700", fontSize: 13, textAlign: "center" },
  skeleton: { backgroundColor: "rgba(255,255,255,0.04)", justifyContent: "flex-end", padding: 20, gap: 8 },
  skeletonTitle: { height: 14, width: "70%", backgroundColor: "rgba(255,255,255,0.12)", borderRadius: 6 },
  skeletonLine: { height: 10, width: "100%", backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 6 },
  skeletonLineShort: { height: 10, width: "80%", backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 6 },
});