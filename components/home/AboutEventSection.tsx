import { useEffect, useRef, useState } from "react";
import { Dimensions, Image, NativeScrollEvent, NativeSyntheticEvent, ScrollView, StyleSheet, Text, TouchableOpacity, View } from "react-native";

const slides = [
  { key: "1", uri: "https://picsum.photos/seed/about1/800/500" },
  { key: "2", uri: "https://picsum.photos/seed/about2/800/500" },
  { key: "3", uri: "https://picsum.photos/seed/about3/800/500" },
  { key: "4", uri: "https://picsum.photos/seed/about4/800/500" },
  { key: "5", uri: "https://picsum.photos/seed/about5/800/500" },
  { key: "6", uri: "https://picsum.photos/seed/about6/800/500" },
  { key: "7", uri: "https://picsum.photos/seed/about7/800/500" },
];

const { width: SCREEN_W } = Dimensions.get("window");
const SLIDER_W = SCREEN_W - 40;

export default function AboutEventSection() {
  const [current, setCurrent] = useState(0);
  const scrollRef = useRef<ScrollView>(null);
  const timerRef  = useRef<ReturnType<typeof setInterval> | null>(null);
  const isAutoScrolling = useRef(false);

  const scrollTo = (index: number) => {
    isAutoScrolling.current = true;
    scrollRef.current?.scrollTo({ x: index * SLIDER_W, animated: true });
    setCurrent(index);
    setTimeout(() => { isAutoScrolling.current = false; }, 800);
  };

  const startTimer = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => {
      setCurrent((prev) => { const next = (prev + 1) % slides.length; scrollTo(next); return next; });
    }, 3500);
  };

  useEffect(() => { startTimer(); return () => { if (timerRef.current) clearInterval(timerRef.current); }; }, []);

  const onMomentumScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (isAutoScrolling.current) return;
    const index = Math.round(e.nativeEvent.contentOffset.x / SLIDER_W);
    setCurrent(index); startTimer();
  };

  return (
    <View style={styles.section}>
      <View style={styles.sliderWrapper}>
        <ScrollView ref={scrollRef} horizontal pagingEnabled={false} snapToInterval={SLIDER_W} snapToAlignment="start" decelerationRate="fast" showsHorizontalScrollIndicator={false} scrollEventThrottle={16} onMomentumScrollEnd={onMomentumScrollEnd} directionalLockEnabled>
          {slides.map((item) => (
            <Image key={item.key} source={{ uri: item.uri }} style={styles.slide} resizeMode="cover" />
          ))}
        </ScrollView>
        <View style={styles.dotsRow}>
          {slides.map((_, i) => (
            <TouchableOpacity key={i} onPress={() => { startTimer(); scrollTo(i); }}>
              <View style={[styles.dot, i === current && styles.dotActive]} />
            </TouchableOpacity>
          ))}
        </View>
      </View>
      <View style={styles.content}>
        <Text style={styles.heading}>About Event</Text>
        <Text style={styles.subheading}>What is OTV Insight?</Text>
        <Text style={styles.body}>OTV Insight is a flagship initiative by Odisha Television Network (OTV) created to recognise and celebrate outstanding digital content creators. It focuses on innovation, influence, creativity, and social impact, empowering Odisha{"'"}s growing digital ecosystem.</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 48, paddingHorizontal: 20, backgroundColor: "#0d0d1a" },
  sliderWrapper: { width: SLIDER_W, borderRadius: 16, overflow: "hidden", marginBottom: 32, shadowColor: "#000", shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.4, shadowRadius: 12, elevation: 10 },
  slide: { width: SLIDER_W, height: 260 },
  dotsRow: { position: "absolute", bottom: 12, alignSelf: "center", flexDirection: "row", gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: "rgba(255,255,255,0.35)" },
  dotActive: { backgroundColor: "#ffffff" },
  content: { gap: 12 },
  heading: { fontSize: 28, fontWeight: "800", color: "#ffffff" },
  subheading: { fontSize: 16, color: "#d1d5db", lineHeight: 24 },
  body: { fontSize: 15, color: "#9ca3af", lineHeight: 24 },
});