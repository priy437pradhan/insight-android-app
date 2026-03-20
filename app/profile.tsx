import AsyncStorage from "@react-native-async-storage/async-storage";
import { Link } from "expo-router";
import { useEffect, useState } from "react";
import { Platform, ScrollView, StatusBar, StyleSheet, Text, TouchableOpacity, View } from "react-native";
import CategorySection from "../components/profile/CategorySection";
import PaymentSection from "../components/profile/PaymentSection";
import ProfileInfoSection from "../components/profile/ProfileInfoSection";
import SocialMediaSection from "../components/profile/SocialMediaSection";
import Header from "../components/ui/Header";
import { useAuth } from "../context/AuthContext";
import { isProfileCompleteForPayment } from "../utils/profileCompletion";

const TABS = [
  { id: "profile",    label: "Profile" },
  { id: "categories", label: "Categories" },
  { id: "social",     label: "Social" },
  { id: "payment",    label: "Payment" },
];

export default function ProfilePage() {
  const { user } = useAuth();
  const [activeTab, setActiveTab]         = useState("profile");
  const [categories, setCategories]       = useState<string[]>([]);
  const [socialProfile, setSocialProfile] = useState<Record<string, string>>({});
  const [errorMsg, setErrorMsg]           = useState("");

  useEffect(() => {
    if (!user?.user_id) return;
    const load = async () => {
      try {
        const cats   = await AsyncStorage.getItem(`categories_${user.user_id}`);
        const social = await AsyncStorage.getItem(`socialProfile_${user.user_id}`);
        if (cats)   setCategories(JSON.parse(cats));
        if (social) setSocialProfile(JSON.parse(social));
      } catch {}
    };
    load();
  }, [user?.user_id]);

  useEffect(() => {
    if (!errorMsg) return;
    const t = setTimeout(() => setErrorMsg(""), 3000);
    return () => clearTimeout(t);
  }, [errorMsg]);

  const { completedSteps, totalSteps, hasProfileImage, hasCategory, hasSocialLink } =
    isProfileCompleteForPayment({ user, categories, social: socialProfile });

  if (!user) {
    return (
      <View style={s.guard}>
        <Text style={s.guardText}>Please login to access your profile</Text>
        <Link href="/login" asChild>
          <TouchableOpacity style={s.guardBtn} activeOpacity={0.85}>
            <Text style={s.guardBtnText}>Go to Login</Text>
          </TouchableOpacity>
        </Link>
      </View>
    );
  }

  const canAccessTab = (id: string) => {
    if (id === "profile")    return true;
    if (id === "categories") return hasProfileImage;
    if (id === "social")     return hasProfileImage && hasCategory;
    if (id === "payment")    return hasProfileImage && hasCategory && hasSocialLink;
    return false;
  };

  const goToNextStep = (current: string) => {
    const order = ["profile", "categories", "social", "payment"];
    const i = order.indexOf(current);
    if (i !== -1 && i < order.length - 1) setActiveTab(order[i + 1]);
  };

  const stepValidations: Record<string, boolean> = { profile: hasProfileImage, categories: hasCategory, social: hasSocialLink };
  const stepErrors: Record<string, string> = {
    profile:    "Please fill all fields and upload a profile image",
    categories: "Please select at least one category",
    social:     "Please add at least one social link",
  };

  const handlePayment = ({ couponId, amount }: { couponId?: number; amount: number }) => {
    console.log("Payment:", { userId: user.user_id, amount, couponId });
  };

  const progress = (completedSteps / totalSteps) * 100;

  return (
    <View style={s.root}>
      <Header />
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.progressSection}>
          <View style={s.progressHeader}>
            <Text style={s.progressLabel}>Profile completion</Text>
            <Text style={s.progressLabel}>{completedSteps}/{totalSteps} completed</Text>
          </View>
          <View style={s.progressTrack}>
            <View style={[s.progressFill, { width: `${progress}%` }]} />
          </View>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabsScroll} contentContainerStyle={s.tabsContent}>
          {TABS.map(tab => {
            const enabled = canAccessTab(tab.id);
            const active  = activeTab === tab.id;
            return (
              <TouchableOpacity key={tab.id} onPress={() => enabled && setActiveTab(tab.id)} disabled={!enabled} style={[s.tab, active && s.tabActive, !enabled && s.tabDisabled]} activeOpacity={0.8}>
                <Text style={[s.tabText, active && s.tabTextActive, !enabled && s.tabTextDisabled]}>{tab.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <View style={s.content}>
          {activeTab === "profile"    && <ProfileInfoSection  onComplete={() => goToNextStep("profile")} />}
          {activeTab === "categories" && <CategorySection     onComplete={() => goToNextStep("categories")} />}
          {activeTab === "social"     && <SocialMediaSection  onComplete={() => goToNextStep("social")} />}
          {activeTab === "payment"    && (
            <PaymentSection
              categories={categories}
              social={socialProfile}
              onPayment={paymentData => {
                if (!hasProfileImage) return setActiveTab("profile");
                if (!hasCategory)     return setActiveTab("categories");
                if (!hasSocialLink)   return setActiveTab("social");
                handlePayment(paymentData);
              }}
            />
          )}
        </View>

        {activeTab !== "payment" && (
          <View style={s.continueRow}>
            {errorMsg ? <Text style={s.errorMsg}>{errorMsg}</Text> : null}
            <TouchableOpacity
              onPress={() => {
                if (!stepValidations[activeTab]) { setErrorMsg(stepErrors[activeTab]); return; }
                setErrorMsg(""); goToNextStep(activeTab);
              }}
              style={s.continueBtn} activeOpacity={0.85}
            >
              <Text style={s.continueBtnText}>Continue →</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#000", paddingTop: Platform.OS === "android" ? (StatusBar.currentHeight ?? 0) : 0 },
  scroll: { paddingBottom: 60 },
  guard: { flex: 1, backgroundColor: "#000", alignItems: "center", justifyContent: "center", gap: 16 },
  guardText: { color: "#9ca3af", fontSize: 16 },
  guardBtn: { backgroundColor: "#f97316", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  guardBtnText: { color: "#fff", fontWeight: "700" },
  progressSection: { paddingHorizontal: 20, paddingTop: 16, paddingBottom: 12 },
  progressHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 8 },
  progressLabel: { color: "#9ca3af", fontSize: 13 },
  progressTrack: { height: 6, backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 3, overflow: "hidden" },
  progressFill: { height: "100%", backgroundColor: "#f97316", borderRadius: 3 },
  tabsScroll: { borderBottomWidth: 1, borderBottomColor: "#1f2937" },
  tabsContent: { paddingHorizontal: 16, gap: 6 },
  tab: { paddingHorizontal: 18, paddingVertical: 12, borderBottomWidth: 2, borderBottomColor: "transparent" },
  tabActive: { borderBottomColor: "#f97316" },
  tabDisabled: { opacity: 0.4 },
  tabText: { color: "#9ca3af", fontWeight: "600", fontSize: 14 },
  tabTextActive: { color: "#f97316" },
  tabTextDisabled: { color: "#4b5563" },
  content: { padding: 16 },
  continueRow: { paddingHorizontal: 20, paddingTop: 8, alignItems: "flex-end", gap: 6 },
  errorMsg: { color: "#f87171", fontSize: 13 },
  continueBtn: { backgroundColor: "#f97316", paddingHorizontal: 24, paddingVertical: 12, borderRadius: 12 },
  continueBtnText: { color: "#fff", fontWeight: "700", fontSize: 14 },
});