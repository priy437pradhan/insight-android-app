import { useRef } from "react";
import { Platform, ScrollView, StatusBar, StyleSheet, View } from "react-native";
import Header from "../ui/Header";
import AboutEventSection from "./AboutEventSection";
import HeroSection from "./HeroSection";

export default function HomeScreen() {
  const scrollRef = useRef<ScrollView>(null);
  const aiFilmY   = useRef<number>(0);

  const scrollToAIFilm = () => {
    scrollRef.current?.scrollTo({ y: aiFilmY.current, animated: true });
  };

  return (
    <View style={styles.root}>
      <Header />
      <ScrollView
  ref={scrollRef}
  style={styles.scroll}
  contentContainerStyle={styles.scrollContent}
>
  <HeroSection onScrollToAIFilm={scrollToAIFilm} />
  <AboutEventSection />

  {/* <View onLayout={(e) => { aiFilmY.current = e.nativeEvent.layout.y; }}>
    <AIFilmSection />
  </View> */}

  {/* <CategoriesSlider /> */}
</ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: "#000000",
    paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0,
  },
  scroll: { flex: 1 },
  scrollContent: { paddingBottom: 40 },
});