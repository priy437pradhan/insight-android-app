import { useRouter } from "expo-router";
import { StyleSheet, Text, TouchableOpacity, View } from "react-native";

export default function AIFilmSection() {
  const router = useRouter();
  return (
    <View style={styles.section}>
      <View style={styles.headingWrapper}>
        <Text style={styles.headingGradient}>AI Short Film</Text>
        <Text style={styles.headingWhite}>Competition 2026</Text>
        <Text style={styles.intro}>Something big is coming. Filmmakers, creators, and storytellers — get ready to bring Odisha{"'"}s culture to life through the power of Artificial Intelligence.</Text>
      </View>
      <View style={styles.pillsRow}>
        {[["🏆","₹50,000 Prize"],["🎬","3–7 Min Films"],["🤖","80% AI-Generated"]].map(([icon, label]) => (
          <View key={label} style={styles.pill}>
            <Text style={styles.pillIcon}>{icon}</Text>
            <Text style={styles.pillLabel}>{label}</Text>
          </View>
        ))}
      </View>
      <View style={styles.card}>
     <Text style={styles.cardBody}>
  OTV invites filmmakers, creators, students, technologists, and storytellers to explore AI-powered cinematic storytelling rooted in <Text style={styles.highlight}>Odisha{"'"}s heritage, culture, and history</Text>. Registration and submission details will be announced soon.
</Text>
        <TouchableOpacity onPress={() => router.push("/ai-shortfilms")} activeOpacity={0.85} style={styles.ctaBtn}>
          <Text style={styles.ctaBtnText}>View Competition Details  →</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingVertical: 56, paddingHorizontal: 20, backgroundColor: "#0f1729", gap: 24 },
  headingWrapper: { alignItems: "center", gap: 8 },
  headingGradient: { fontSize: 36, fontWeight: "900", color: "#f97316", textAlign: "center", textShadowColor: "rgba(249,115,22,0.4)", textShadowOffset: { width: 0, height: 0 }, textShadowRadius: 16 },
  headingWhite: { fontSize: 32, fontWeight: "900", color: "#ffffff", textAlign: "center" },
  intro: { color: "#d1d5db", fontSize: 15, lineHeight: 24, textAlign: "center", marginTop: 4 },
  pillsRow: { flexDirection: "row", flexWrap: "wrap", justifyContent: "center", gap: 10 },
  pill: { flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(15,23,42,0.9)", borderWidth: 1, borderColor: "rgba(249,115,22,0.3)", borderRadius: 999, paddingHorizontal: 16, paddingVertical: 8 },
  pillIcon: { fontSize: 14 },
  pillLabel: { color: "#ffffff", fontWeight: "700", fontSize: 13 },
  card: { backgroundColor: "rgba(15,23,42,0.9)", borderWidth: 1, borderColor: "rgba(249,115,22,0.3)", borderRadius: 24, padding: 24, alignItems: "center", gap: 20, elevation: 4 },
  cardBody: { color: "#d1d5db", fontSize: 15, lineHeight: 26, textAlign: "center" },
  highlight: { color: "#fb923c", fontWeight: "700" },
  ctaBtn: { backgroundColor: "#f97316", paddingVertical: 14, paddingHorizontal: 28, borderRadius: 999, elevation: 4 },
  ctaBtnText: { color: "#000000", fontWeight: "800", fontSize: 15 },
});