import AsyncStorage from "@react-native-async-storage/async-storage";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
    Alert,
    Dimensions,
    FlatList,
    Image,
    Linking,
    Modal,
    RefreshControl,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from "react-native";
import { useAuth } from "../context/AuthContext";


import { categoryService } from "../service/categoryService";
import { getUserParticipation } from "../service/userService";
import { voteService } from "../service/voteService";

const { width: W } = Dimensions.get("window");
const CDN = process.env.EXPO_PUBLIC_CDN_URL ?? "";

// ── Voted map stored per user ─────────────────────────────────────────────────
const votedMapKey = (userId: string | null) =>
  `voted_user_map_${userId ?? "guest"}`;

// ── Types ────────────────────────────────────────────────────────────────────
interface Category {
  id: number;
  category_name: string;
}
interface Participant {
  id: number;
  user_id: number;
  name: string;
  profile_image?: string;
  vote_count?: number;
  is_nominated?: number;
  is_payment?: number;
  insta_url?: string;
  youtube_url?: string;
  fb_url?: string;
  email?: string;
  phone?: string;
  categoryId?: number;
  categoryName?: string;
}

/* ─────────────────────────────────────────────────────────────────────────────
   SKELETON CARD
───────────────────────────────────────────────────────────────────────────── */
function SkeletonCard() {
  return (
    <View style={sk.card}>
      <View style={sk.image} />
      <View style={sk.line1} />
      <View style={sk.line2} />
    </View>
  );
}
const sk = StyleSheet.create({
  card: {
    flex: 1,
    margin: 6,
    borderRadius: 16,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.06)",
    aspectRatio: 2 / 3,
    overflow: "hidden",
  },
  image: { flex: 1, backgroundColor: "rgba(255,255,255,0.08)" },
  line1: {
    height: 12,
    width: "65%",
    backgroundColor: "rgba(255,255,255,0.15)",
    borderRadius: 6,
    margin: 10,
    marginBottom: 4,
  },
  line2: {
    height: 9,
    width: "40%",
    backgroundColor: "rgba(255,255,255,0.08)",
    borderRadius: 6,
    marginHorizontal: 10,
    marginBottom: 10,
  },
});

/* ─────────────────────────────────────────────────────────────────────────────
   PARTICIPANT CARD
───────────────────────────────────────────────────────────────────────────── */
interface CardProps {
  p: Participant;
  isGlobal: boolean;
  isAdmin: boolean;
  showNominated: boolean;
  canVote: boolean;
  votedCategoryIds: Set<number>;
  votedUserMap: Record<number, number>;
  activeCategory: Category | null;
  submitting: boolean;
  emailedIds: Set<number>;
  refundedIds: Set<number>;
  onNominate: (p: Participant) => void;
  onUnNominate: (p: Participant) => void;
  onVote: (p: Participant) => void;
  onRefund: (p: Participant) => void;
  onEmail: (p: Participant) => void;
}

function ParticipantCard({
  p, isGlobal, isAdmin, showNominated, canVote,
  votedCategoryIds, votedUserMap, activeCategory,
  submitting, emailedIds, refundedIds,
  onNominate, onUnNominate, onVote, onRefund, onEmail,
}: CardProps) {
  const catId = isGlobal ? p.categoryId! : activeCategory?.id!;
  const hasVotedThisCategory = votedCategoryIds.has(catId);
  const isVotedUser = votedUserMap[catId] === Number(p.user_id);

  const imgUri = p.profile_image
    ? `${CDN}/${p.profile_image}`
    : "https://via.placeholder.com/400x600?text=No+Image";

  // vote button style
  const voteBtnStyle = isVotedUser
    ? { backgroundColor: "#f97316", borderColor: "rgba(251,191,36,0.6)" }
    : hasVotedThisCategory
    ? { backgroundColor: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.06)" }
    : { backgroundColor: "rgba(10,10,10,0.75)", borderColor: "rgba(255,255,255,0.18)" };

  const CARD_W = (W - 48) / 2; // 2 columns with padding

  return (
    <View style={[pc.card, { width: CARD_W }]}>
      {/* full-bleed image */}
      <Image source={{ uri: imgUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />

      {/* gradient overlay */}
      <View style={pc.overlay} />

      {/* vote button — top right */}
      {canVote && (
        <TouchableOpacity
          disabled={submitting || hasVotedThisCategory}
          onPress={() => onVote({ ...p, categoryId: catId })}
          style={[pc.voteBtn, voteBtnStyle]}
          activeOpacity={0.8}
        >
          <Text style={[pc.voteBtnText, hasVotedThisCategory && !isVotedUser && { color: "rgba(255,255,255,0.2)" }]}>
            {isVotedUser ? "✓ Voted" : "Vote"}
          </Text>
        </TouchableOpacity>
      )}

      {/* admin nominate/un-nominate — top left */}
      {isAdmin && !isGlobal && (
        <TouchableOpacity
          onPress={() => showNominated ? onUnNominate(p) : onNominate(p)}
          style={[pc.nominateBtn, { backgroundColor: showNominated ? "rgba(239,68,68,0.82)" : "rgba(59,130,246,0.82)" }]}
          activeOpacity={0.8}
        >
          <Text style={pc.nominateBtnText}>
            {showNominated ? "✕ Un-Nominate" : "✓ Nominate"}
          </Text>
        </TouchableOpacity>
      )}

      {/* bottom info */}
      <View style={pc.info}>
        {isGlobal && (
          <View style={pc.catBadge}>
            <Text style={pc.catBadgeText} numberOfLines={1}>{p.categoryName}</Text>
          </View>
        )}
        <Text style={pc.name} numberOfLines={2}>{p.name}</Text>
        {isAdmin && (
          <Text style={pc.votes}>★ {p.vote_count || 0} votes</Text>
        )}

        {/* social links */}
        <View style={pc.socialRow}>
          {p.insta_url ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(p.insta_url!)}
              style={pc.socialBtn}
            >
              <Text style={pc.socialIcon}>📸</Text>
            </TouchableOpacity>
          ) : null}
          {p.youtube_url ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(p.youtube_url!)}
              style={pc.socialBtn}
            >
              <Text style={pc.socialIcon}>▶️</Text>
            </TouchableOpacity>
          ) : null}
          {p.fb_url ? (
            <TouchableOpacity
              onPress={() => Linking.openURL(p.fb_url!)}
              style={pc.socialBtn}
            >
              <Text style={pc.socialIcon}>👤</Text>
            </TouchableOpacity>
          ) : null}

          {/* admin actions */}
          {isAdmin && !isGlobal && (
            <View style={pc.adminActions}>
              {p.email ? (
                <TouchableOpacity
                  onPress={() => onEmail(p)}
                  style={[pc.adminBtn, { borderColor: emailedIds.has(p.id) ? "rgba(168,85,247,0.9)" : "rgba(168,85,247,0.4)", backgroundColor: emailedIds.has(p.id) ? "rgba(168,85,247,0.55)" : "rgba(168,85,247,0.15)" }]}
                >
                  <Text style={{ fontSize: 11 }}>✉️</Text>
                </TouchableOpacity>
              ) : null}
              {!showNominated ? (
                <TouchableOpacity
                  onPress={() => onRefund(p)}
                  style={[pc.adminBtn, { borderColor: refundedIds.has(p.id) ? "rgba(234,179,8,0.9)" : "rgba(234,179,8,0.4)", backgroundColor: refundedIds.has(p.id) ? "rgba(234,179,8,0.55)" : "rgba(234,179,8,0.15)" }]}
                >
                  <Text style={{ fontSize: 11 }}>🔄</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>
      </View>
    </View>
  );
}

const CARD_H = ((W - 48) / 2) * (3 / 2); // aspect ratio 2/3
const pc = StyleSheet.create({
  card: {
    margin: 6,
    borderRadius: 16,
    height: CARD_H,
    overflow: "hidden",
    backgroundColor: "#111",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    
    // RN doesn't support CSS gradients natively — use a dark bottom half
    top: "50%",
    backgroundColor: "rgba(0,0,0,0.7)",
  },
  voteBtn: {
    position: "absolute",
    top: 10,
    right: 10,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    zIndex: 10,
  },
  voteBtnText: { color: "#fff", fontWeight: "700", fontSize: 11 },
  nominateBtn: {
    position: "absolute",
    top: 10,
    left: 10,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 999,
    zIndex: 10,
  },
  nominateBtnText: { color: "#fff", fontWeight: "700", fontSize: 10 },
  info: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    padding: 10,
    zIndex: 10,
  },
  catBadge: {
    alignSelf: "flex-start",
    backgroundColor: "rgba(0,0,0,0.55)",
    borderWidth: 1,
    borderColor: "rgba(251,146,60,0.45)",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
    marginBottom: 4,
  },
  catBadgeText: { color: "rgba(251,146,60,0.95)", fontSize: 9, fontWeight: "600" },
  name: {
    color: "#fff",
    fontWeight: "800",
    fontSize: 13,
    lineHeight: 18,
    textShadowColor: "rgba(0,0,0,0.9)",
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 4,
  },
  votes: { color: "rgba(251,146,60,0.9)", fontSize: 11, fontWeight: "600", marginTop: 2 },
  socialRow: { flexDirection: "row", alignItems: "center", marginTop: 6, gap: 4 },
  socialBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.15)",
    alignItems: "center",
    justifyContent: "center",
  },
  socialIcon: { fontSize: 10 },
  adminActions: { flexDirection: "row", gap: 4, marginLeft: "auto" },
  adminBtn: {
    width: 26,
    height: 26,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});

/* ─────────────────────────────────────────────────────────────────────────────
   VOTE PAGE
───────────────────────────────────────────────────────────────────────────── */
export default function VotePage() {
  const { user } = useAuth();
  const isAdmin = Number(user?.role_id) === 1;
  const canVote = [1, 2, 3].includes(Number(user?.role_id));

  // ── State ─────────────────────────────────────────────────────────────────
  const [categories, setCategories]           = useState<Category[]>([]);
  const [activeCategory, setActiveCategory]   = useState<Category | null>(null);
  const [participants, setParticipants]       = useState<Participant[]>([]);
  const [loading, setLoading]                 = useState(false);
  const [refreshing, setRefreshing]           = useState(false);
  const [showNominated, setShowNominated]     = useState(true);
  const [refreshKey, setRefreshKey]           = useState(0);
  const [search, setSearch]                   = useState("");
  const [nominatedAll, setNominatedAll]       = useState<Participant[]>([]);
  const [nominatedLoaded, setNominatedLoaded] = useState(false);
  const [confirmUser, setConfirmUser]         = useState<Participant | null>(null);
  const [submitting, setSubmitting]           = useState(false);
  const [toast, setToast]                     = useState({ msg: "", type: "success" });
  const [catDrawerOpen, setCatDrawerOpen]     = useState(false);

  // persisted sets
  const [emailedIds, setEmailedIds]   = useState<Set<number>>(new Set());
  const [refundedIds, setRefundedIds] = useState<Set<number>>(new Set());
  const [votedUserMap, setVotedUserMap] = useState<Record<number, number>>({});

  const fetchingRef = useRef(false);

  // ── Load persisted data ───────────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      try {
        const [emailed, refunded, vmap] = await Promise.all([
          AsyncStorage.getItem("admin_emailed_ids"),
          AsyncStorage.getItem("admin_refunded_ids"),
          AsyncStorage.getItem(votedMapKey(user?.id ?? null)),
        ]);
        if (emailed) setEmailedIds(new Set(JSON.parse(emailed)));
        if (refunded) setRefundedIds(new Set(JSON.parse(refunded)));
        if (vmap)    setVotedUserMap(JSON.parse(vmap));
      } catch {}
    };
    load();
  }, [user?.id]);

  // ── Derived ───────────────────────────────────────────────────────────────
  const votedCategoryIds = useMemo(
    () => new Set(Object.keys(votedUserMap).map(Number)),
    [votedUserMap]
  );
  const isGlobalSearching = search.trim().length > 0;

  // ── Toast ─────────────────────────────────────────────────────────────────
  const showToast = (msg: string, type = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: "", type: "success" }), 3000);
  };

  // ── Persist votedUserMap ──────────────────────────────────────────────────
  const setVotedUserMapPersist = useCallback(
    (updater: (prev: Record<number, number>) => Record<number, number>) => {
      setVotedUserMap((prev) => {
        const next = updater(prev);
        AsyncStorage.setItem(votedMapKey(user?.id ?? null), JSON.stringify(next));
        return next;
      });
    },
    [user?.id]
  );

  // ── Load categories ───────────────────────────────────────────────────────
  useEffect(() => {
    categoryService.getAll().then((data: Category[]) => {
      if (Array.isArray(data) && data.length) {
        setCategories(data);
        setActiveCategory(data[0]);
      }
    });
  }, []);

  // ── Preload all nominated (for search) ───────────────────────────────────
  useEffect(() => {
    if (categories.length === 0 || nominatedLoaded || fetchingRef.current) return;
    fetchingRef.current = true;
    Promise.all(
      categories.map((cat) =>
        voteService
          .getParticipantsByCategory(cat.id, 1, 1)
          .then((res: Participant[]) =>
            (res || []).map((p) => ({ ...p, categoryName: cat.category_name, categoryId: cat.id }))
          )
          .catch(() => [] as Participant[])
      )
    ).then((results) => {
      const seen = new Set<string>();
      const merged = results.flat().filter((p) => {
        const key = `${p.categoryId}-${p.user_id}`;
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
      setNominatedAll(merged);
      setNominatedLoaded(true);
      fetchingRef.current = false;
    });
  }, [categories, nominatedLoaded]);

  // ── Load participants for active category ─────────────────────────────────
  useEffect(() => {
    if (!activeCategory) return;
    setLoading(true);
    setParticipants([]);
    const isNominatedParam = isAdmin ? (showNominated ? 1 : 0) : 1;

    voteService
      .getParticipantsByCategory(activeCategory.id, 1, isNominatedParam)
      .then(async (res: Participant[]) => {
        let data = res || [];
        if (isAdmin) {
          try {
            const pr = await getUserParticipation(activeCategory.id);
            if (pr?.success && pr?.data) {
              const countMap: Record<number, number> = {};
              pr.data.forEach((item: any) => {
                countMap[item.user_id] = Number(item.vote_count || 0);
              });
              data = data.map((p) => ({
                ...p,
                vote_count: countMap[p.user_id] ?? p.vote_count ?? 0,
              }));
            }
          } catch {}
        }
        setParticipants(data);
        try {
          const vs = await voteService.getVoteStatus(activeCategory.id);
          if (vs?.already_voted) {
            setVotedUserMapPersist((prev) => ({
              ...prev,
              [activeCategory.id]: Number(vs.participate_user_id),
            }));
          }
        } catch {}
      })
      .finally(() => setLoading(false));
  }, [activeCategory?.id, showNominated, refreshKey]);

  // ── Sorted participants ───────────────────────────────────────────────────
  const sortedParticipants = useMemo(
    () => [...participants].sort((a, b) => Number(b.vote_count || 0) - Number(a.vote_count || 0)),
    [participants]
  );

  // ── Global search results ─────────────────────────────────────────────────
  const globalResults = useMemo(() => {
    if (!search.trim()) return [];
    const q = search.toLowerCase();
    return nominatedAll.filter((p) => p.name?.toLowerCase().includes(q));
  }, [nominatedAll, search]);

  // ── Pull to refresh ───────────────────────────────────────────────────────
  const onRefresh = useCallback(() => {
    setRefreshing(true);
    setRefreshKey((k) => k + 1);
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  // ── Vote ──────────────────────────────────────────────────────────────────
  const confirmVote = async () => {
    if (!confirmUser || submitting) return;
    setSubmitting(true);
    try {
      const catId = confirmUser.categoryId ?? activeCategory!.id;
      await voteService.vote(catId, confirmUser.user_id);
      setParticipants((prev) =>
        prev.map((p) =>
          String(p.user_id) === String(confirmUser.user_id)
            ? { ...p, vote_count: Number(p.vote_count || 0) + 1 }
            : p
        )
      );
      setVotedUserMapPersist((prev) => ({
        ...prev,
        [catId]: Number(confirmUser.user_id),
      }));
      showToast("Voted successfully ✅");
      setConfirmUser(null);
    } catch (err: any) {
      if (err?.already_voted) {
        const catId = confirmUser.categoryId ?? activeCategory!.id;
        setVotedUserMapPersist((prev) => ({
          ...prev,
          [catId]: Number(err.participate_user_id),
        }));
        showToast("Already voted in this category ❌", "error");
      } else {
        showToast("Something went wrong ❌", "error");
      }
      setConfirmUser(null);
    } finally {
      setSubmitting(false);
    }
  };

  // ── Nominate ──────────────────────────────────────────────────────────────
  const handleNominate = async (p: Participant) => {
    try {
      const result = await categoryService.updateParticipation(p.id, { is_nominated: 1 });
      if (!result.success) throw new Error(result.message || "Failed");
      showToast(`${p.name} nominated ✅`);
      setNominatedAll((prev) => {
        const exists = prev.some(
          (x) => x.user_id === p.user_id && x.categoryId === activeCategory?.id
        );
        if (exists) return prev;
        return [...prev, { ...p, categoryName: activeCategory?.category_name, categoryId: activeCategory?.id }];
      });
      setTimeout(() => { setShowNominated(true); setRefreshKey((k) => k + 1); }, 600);
    } catch (err: any) {
      showToast(err.message || "Failed ❌", "error");
    }
  };

  // ── Un-nominate ───────────────────────────────────────────────────────────
  const handleUnNominate = async (p: Participant) => {
    try {
      const result = await categoryService.updateParticipation(p.id, { is_nominated: 0 });
      if (!result.success) throw new Error(result.message || "Failed");
      showToast(`${p.name} removed ✅`);
      setNominatedAll((prev) =>
        prev.filter((x) => !(x.user_id === p.user_id && x.categoryId === activeCategory?.id))
      );
      setTimeout(() => { setShowNominated(false); setRefreshKey((k) => k + 1); }, 600);
    } catch (err: any) {
      showToast(err.message || "Failed ❌", "error");
    }
  };

  // ── Refund ────────────────────────────────────────────────────────────────
  const handleRefund = (p: Participant) => {
    Alert.alert("Refund", `Refund payment for ${p.name}?`, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Confirm",
        style: "destructive",
        onPress: async () => {
          try {
            const result = await categoryService.updateParticipation(p.id, { is_payment: 0 });
            if (!result.success) throw new Error(result.message || "Failed");
            showToast(`${p.name} refunded ✅`);
            const next = new Set(refundedIds).add(p.id);
            setRefundedIds(next);
            await AsyncStorage.setItem("admin_refunded_ids", JSON.stringify([...next]));
            setRefreshKey((k) => k + 1);
          } catch (err: any) {
            showToast(err.message || "Failed ❌", "error");
          }
        },
      },
    ]);
  };

  // ── Email ─────────────────────────────────────────────────────────────────
  const handleEmail = async (p: Participant) => {
    if (!p.email) return showToast("No email found", "error");
    const subject = encodeURIComponent(`OTV Insight - ${activeCategory?.category_name ?? ""}`);
    const body    = encodeURIComponent(`Dear ${p.name},`);
    Linking.openURL(`mailto:${p.email}?subject=${subject}&body=${body}`);
    const next = new Set(emailedIds).add(p.id);
    setEmailedIds(next);
    await AsyncStorage.setItem("admin_emailed_ids", JSON.stringify([...next]));
  };

  // ── Shared card props ─────────────────────────────────────────────────────
  const cardProps = {
    isAdmin, showNominated, canVote,
    votedCategoryIds, votedUserMap,
    activeCategory, submitting,
    emailedIds, refundedIds,
    onNominate: handleNominate,
    onUnNominate: handleUnNominate,
    onVote: setConfirmUser,
    onRefund: handleRefund,
    onEmail: handleEmail,
  };

  // ── Auth guard ────────────────────────────────────────────────────────────
  if (!user) {
    return (
      <View style={styles.authGuard}>
        <Text style={styles.authGuardText}>Please login to vote</Text>
      </View>
    );
  }

  const displayList = isGlobalSearching ? globalResults : sortedParticipants;
  const isLoadingData = isGlobalSearching ? !nominatedLoaded : loading;

  /* ───────────────────────────────────────────────────────────────────────────
     RENDER
  ─────────────────────────────────────────────────────────────────────────── */
  return (
    <View style={styles.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0a0a14" />

      {/* ── Category drawer modal ── */}
      <Modal visible={catDrawerOpen} transparent animationType="slide" onRequestClose={() => setCatDrawerOpen(false)}>
        <View style={styles.catDrawerBackdrop}>
          <TouchableOpacity style={StyleSheet.absoluteFill} onPress={() => setCatDrawerOpen(false)} />
          <View style={styles.catDrawer}>
            <View style={styles.catDrawerHandle} />
            <Text style={styles.catDrawerTitle}>Select Category</Text>
            <ScrollView showsVerticalScrollIndicator={false}>
              {categories.map((cat) => {
                const isActive = activeCategory?.id === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => { setActiveCategory(cat); setSearch(""); setCatDrawerOpen(false); }}
                    style={[styles.catItem, isActive && styles.catItemActive]}
                    activeOpacity={0.7}
                  >
                    {isActive && <Text style={styles.catItemArrow}>▶ </Text>}
                    <Text style={[styles.catItemText, isActive && styles.catItemTextActive]} numberOfLines={2}>
                      {cat.category_name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── Vote confirm modal ── */}
      <Modal visible={!!confirmUser} transparent animationType="fade" onRequestClose={() => setConfirmUser(null)}>
        <View style={styles.confirmBackdrop}>
          <View style={styles.confirmCard}>
            <View style={styles.confirmBar} />
            <Text style={styles.confirmTitle}>Confirm Vote</Text>
            {confirmUser?.categoryName && (
              <Text style={styles.confirmCat}>{confirmUser.categoryName}</Text>
            )}
            <Text style={styles.confirmBody}>
              Vote for <Text style={{ color: "#fff", fontWeight: "800" }}>{confirmUser?.name}</Text>?
            </Text>
            <View style={styles.confirmBtns}>
              <TouchableOpacity
                onPress={confirmVote}
                disabled={submitting}
                style={[styles.confirmYes, submitting && { opacity: 0.5 }]}
                activeOpacity={0.8}
              >
                <Text style={styles.confirmYesText}>{submitting ? "Submitting…" : "Yes"}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => setConfirmUser(null)}
                style={styles.confirmNo}
                activeOpacity={0.8}
              >
                <Text style={styles.confirmNoText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Main scroll ── */}
      <FlatList
        data={isLoadingData ? [] : displayList}
        keyExtractor={(item) => `${item.categoryId ?? activeCategory?.id}-${item.user_id}`}
        numColumns={2}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#f97316" />}
        ListHeaderComponent={
          <View>
            {/* category selector pill */}
            <TouchableOpacity
              onPress={() => setCatDrawerOpen(true)}
              style={styles.catSelector}
              activeOpacity={0.8}
            >
              <Text style={styles.catSelectorText} numberOfLines={1}>
                {isGlobalSearching ? "Search Results" : activeCategory?.category_name ?? "Select Category"}
              </Text>
              <Text style={styles.catSelectorChevron}>▼</Text>
            </TouchableOpacity>

            {/* admin tabs */}
            {isAdmin && !isGlobalSearching && (
              <View style={styles.tabs}>
                <TouchableOpacity
                  onPress={() => setShowNominated(true)}
                  style={[styles.tab, showNominated && styles.tabActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.tabText, showNominated && styles.tabTextActive]}>Nominated</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { setShowNominated(false); setSearch(""); }}
                  style={[styles.tab, !showNominated && styles.tabActive]}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.tabText, !showNominated && styles.tabTextActive]}>Not Nominated</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* search bar */}
            {!(isAdmin && !showNominated) && (
              <View style={styles.searchRow}>
                <Text style={styles.searchIcon}>🔍</Text>
                <TextInput
                  value={search}
                  onChangeText={setSearch}
                  placeholder="Search participants…"
                  placeholderTextColor="#6b7280"
                  style={styles.searchInput}
                />
                {search.length > 0 && (
                  <TouchableOpacity onPress={() => setSearch("")} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Text style={styles.searchClear}>✕</Text>
                  </TouchableOpacity>
                )}
              </View>
            )}

            {/* count / status line */}
            <Text style={styles.countText}>
              {isLoadingData ? "Loading…" :
                isGlobalSearching
                  ? `${globalResults.length} result${globalResults.length !== 1 ? "s" : ""} across all categories`
                  : `${participants.length} participant${participants.length !== 1 ? "s" : ""}`}
            </Text>
          </View>
        }
        ListEmptyComponent={
          isLoadingData ? (
            <View style={styles.skeletonGrid}>
              {Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)}
            </View>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyText}>No participants found</Text>
            </View>
          )
        }
        renderItem={({ item }) => (
          <ParticipantCard
            p={item}
            isGlobal={isGlobalSearching}
            {...cardProps}
          />
        )}
      />

      {/* Toast */}
      {toast.msg ? (
        <View style={[styles.toast, toast.type === "error" ? styles.toastError : styles.toastSuccess]}>
          <Text style={styles.toastText}>{toast.msg}</Text>
        </View>
      ) : null}
    </View>
  );
}

/* ─────────────────────────────────────────────────────────────────────────────
   STYLES
───────────────────────────────────────────────────────────────────────────── */
const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a14" },

  authGuard: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#0a0a14" },
  authGuardText: { color: "#fff", fontSize: 16 },

  listContent: { padding: 12, paddingBottom: 80 },

  /* category selector */
  catSelector: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "rgba(0,0,0,0.7)",
    borderWidth: 1,
    borderColor: "rgba(251,146,60,0.4)",
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 12,
  },
  catSelectorText:    { color: "#fff", fontWeight: "600", fontSize: 14, flex: 1 },
  catSelectorChevron: { color: "#fb923c", marginLeft: 8 },

  /* admin tabs */
  tabs: {
    flexDirection: "row",
    backgroundColor: "rgba(0,0,0,0.6)",
    borderWidth: 1,
    borderColor: "rgba(249,115,22,0.3)",
    borderRadius: 12,
    padding: 4,
    marginBottom: 12,
  },
  tab: { flex: 1, paddingVertical: 10, borderRadius: 10, alignItems: "center" },
  tabActive: { backgroundColor: "#f97316" },
  tabText: { color: "#9ca3af", fontWeight: "600", fontSize: 13 },
  tabTextActive: { color: "#fff" },

  /* search */
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(0,0,0,0.6)",
    borderWidth: 1,
    borderColor: "rgba(249,115,22,0.3)",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    gap: 8,
  },
  searchIcon:  { fontSize: 14 },
  searchInput: { flex: 1, color: "#fff", fontSize: 14, padding: 0 },
  searchClear: { color: "#9ca3af", fontSize: 14 },

  countText: { color: "#6b7280", fontSize: 12, marginBottom: 8, marginLeft: 4 },

  /* skeleton grid */
  skeletonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },

  /* empty */
  empty: { alignItems: "center", paddingVertical: 60 },
  emptyText: { color: "#6b7280", fontSize: 15 },

  /* category drawer */
  catDrawerBackdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.6)" },
  catDrawer: {
    backgroundColor: "rgba(12,14,28,0.99)",
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(249,115,22,0.3)",
    maxHeight: "70%",
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  catDrawerHandle: {
    width: 40, height: 4, borderRadius: 2,
    backgroundColor: "rgba(255,255,255,0.2)",
    alignSelf: "center",
    marginVertical: 12,
  },
  catDrawerTitle: { color: "#fb923c", fontWeight: "700", fontSize: 13, letterSpacing: 2, textTransform: "uppercase", marginBottom: 12 },
  catItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 14,
    paddingHorizontal: 12,
    borderRadius: 12,
    marginBottom: 4,
    backgroundColor: "rgba(255,255,255,0.03)",
  },
  catItemActive: { backgroundColor: "rgba(249,115,22,0.15)" },
  catItemArrow: { color: "#fb923c", fontWeight: "700" },
  catItemText: { color: "#d1d5db", fontSize: 14, fontWeight: "500", flex: 1 },
  catItemTextActive: { color: "#fb923c", fontWeight: "700" },

  /* confirm modal */
  confirmBackdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.85)", alignItems: "center", justifyContent: "center", padding: 24 },
  confirmCard: {
    width: "100%",
    maxWidth: 340,
    backgroundColor: "#0a0a0f",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(201,168,76,0.3)",
    padding: 24,
    alignItems: "center",
  },
  confirmBar:  { width: 48, height: 2, backgroundColor: "#c9a84c", marginBottom: 16 },
  confirmTitle:{ color: "#fff", fontSize: 20, fontWeight: "900", marginBottom: 4 },
  confirmCat:  { color: "#c9a84c", fontSize: 11, fontWeight: "700", letterSpacing: 3, textTransform: "uppercase", marginBottom: 14 },
  confirmBody: { color: "#d1d5db", fontSize: 15, textAlign: "center", marginBottom: 24 },
  confirmBtns: { flexDirection: "row", gap: 12, width: "100%" },
  confirmYes: {
    flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center",
    backgroundColor: "rgba(201,168,76,0.15)",
    borderWidth: 1, borderColor: "rgba(201,168,76,0.5)",
  },
  confirmYesText: { color: "#c9a84c", fontWeight: "900", fontSize: 14, letterSpacing: 2, textTransform: "uppercase" },
  confirmNo: {
    flex: 1, paddingVertical: 14, borderRadius: 12, alignItems: "center",
    backgroundColor: "rgba(255,255,255,0.06)",
    borderWidth: 1, borderColor: "rgba(255,255,255,0.12)",
  },
  confirmNoText: { color: "#fff", fontWeight: "700", fontSize: 14, textTransform: "uppercase" },

  /* toast */
  toast: {
    position: "absolute",
    bottom: 24,
    left: 16,
    right: 16,
    borderRadius: 12,
    paddingHorizontal: 20,
    paddingVertical: 14,
    alignItems: "center",
  },
  toastSuccess: { backgroundColor: "#16a34a" },
  toastError:   { backgroundColor: "#dc2626" },
  toastText:    { color: "#fff", fontWeight: "600", fontSize: 14 },
});