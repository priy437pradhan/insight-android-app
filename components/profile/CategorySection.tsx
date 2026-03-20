import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useMemo, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { categoryService } from "../../service/categoryService";

interface Category {
  id: number;
  category_name: string;
}

interface Props {
  onComplete?: () => void;
}

const PRIORITY_CATEGORY_ID = 20;

export default function CategorySection({ onComplete }: Props) {
  const { user } = useAuth();
  const userId = user?.user_id ?? user?.id;

  const [categories, setCategories]               = useState<Category[]>([]);
  const [selectedCategories, setSelectedCategories] = useState<string[]>([]);
  const [initialCategories, setInitialCategories]   = useState<string[]>([]);
  const [isEditing, setIsEditing]                 = useState(false);
  const [loading, setLoading]                     = useState(true);
  const [submitting, setSubmitting]               = useState(false);
  const [error, setError]                         = useState("");
  const [limitMessage, setLimitMessage]           = useState("");

  /* ── Load data ── */
  useEffect(() => {
    if (!userId) { setLoading(false); return; }
    (async () => {
      try {
        setLoading(true);
        const [allCats, participated] = await Promise.all([
          categoryService.getAll(),
          categoryService.getParticipated(userId),
        ]);
        setCategories(allCats || []);
        const ids = Array.isArray(participated)
          ? participated.map((i: any) => String(i.category_id))
          : [];
        setSelectedCategories(ids);
        setInitialCategories(ids);
      } catch {
        setError("Failed to load categories");
      } finally {
        setLoading(false);
      }
    })();
  }, [userId]);

  /* ── Sort: selected first, then priority ── */
  const sortedCategories = useMemo(() => {
    return [...categories].sort((a, b) => {
      const aS = selectedCategories.includes(String(a.id));
      const bS = selectedCategories.includes(String(b.id));
      if (aS && !bS) return -1;
      if (!aS && bS) return 1;
      if (a.id === PRIORITY_CATEGORY_ID) return -1;
      if (b.id === PRIORITY_CATEGORY_ID) return 1;
      return 0;
    });
  }, [categories, selectedCategories]);

  const maxReached = selectedCategories.length >= 3;

  /* ── Toggle ── */
  const handleToggle = (id: string) => {
    if (!isEditing) return;
    setError(""); setLimitMessage("");
    if (selectedCategories.includes(id)) {
      setSelectedCategories(p => p.filter(c => c !== id));
      return;
    }
    if (maxReached) { setLimitMessage("Unselect one to select another"); return; }
    setSelectedCategories(p => [...p, id]);
  };

  /* ── Save ── */
  const handleSave = async () => {
    if (!isEditing) return;
    if (selectedCategories.length === 0) {
      setError("Please select at least one category"); return;
    }
    try {
      setSubmitting(true); setError(""); setLimitMessage("");
      await categoryService.participateCategory({
        user_id: userId,
        category_ids: selectedCategories.map(Number),
      });
      await AsyncStorage.setItem(
        `categories_${userId}`,
        JSON.stringify(selectedCategories)
      );
      setInitialCategories(selectedCategories);
      setIsEditing(false);
      onComplete?.();
    } catch {
      setError("Failed to update categories");
    } finally {
      setSubmitting(false);
    }
  };

  /* ── Clear ── */
  const handleClear = () => {
    setSelectedCategories(initialCategories);
    setLimitMessage(""); setError("");
  };

  return (
    <View style={s.card}>
      <Text style={s.title}>Choose Categories</Text>
      <Text style={s.sub}>Select up to <Text style={s.white}>3</Text> categories</Text>

      {limitMessage ? <Text style={s.warn}>⚠ {limitMessage}</Text> : <View style={s.warnSpace} />}
      {error ? <Text style={s.error}>{error}</Text> : null}

      {/* List */}
      {loading ? (
        <ActivityIndicator color="#f97316" style={{ marginVertical: 20 }} />
      ) : (
        <ScrollView style={s.list} showsVerticalScrollIndicator={false} nestedScrollEnabled>
          {sortedCategories.map(cat => {
            const id = String(cat.id);
            const checked = selectedCategories.includes(id);
            const disabled = !isEditing || (!checked && maxReached);
            return (
              <TouchableOpacity
                key={id}
                onPress={() => {
                  if (!isEditing) setIsEditing(true);
                  handleToggle(id);
                }}
                disabled={disabled && isEditing}
                style={[s.item, checked && s.itemChecked, disabled && !checked && s.itemDisabled]}
                activeOpacity={0.7}
              >
                {/* checkbox */}
                <View style={[s.checkbox, checked && s.checkboxChecked]}>
                  {checked && <Text style={s.checkmark}>✓</Text>}
                </View>
                <Text style={[s.itemText, disabled && !checked && s.itemTextDisabled]}>
                  {cat.category_name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <Text style={s.count}>
        Selected: <Text style={s.white}>{selectedCategories.length}/3</Text>
      </Text>

      {/* Actions */}
      <View style={s.actions}>
        {!isEditing ? (
          <TouchableOpacity onPress={() => { setIsEditing(true); setLimitMessage(""); }} style={s.btnPrimary} activeOpacity={0.85}>
            <Text style={s.btnPrimaryText}>
              {initialCategories.length ? "Update Categories" : "Choose Categories"}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={s.row}>
            <TouchableOpacity onPress={handleSave} disabled={submitting} style={[s.btnPrimary, { flex: 1 }, submitting && s.disabled]} activeOpacity={0.85}>
              {submitting
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.btnPrimaryText}>Save</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleClear} style={[s.btnSecondary, { flex: 1 }]} activeOpacity={0.85}>
              <Text style={s.btnSecondaryText}>Clear</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#0f172a", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", padding: 20, flex: 1 },
  title: { color: "#fff", fontSize: 18, fontWeight: "800", marginBottom: 4 },
  sub: { color: "#9ca3af", fontSize: 13, marginBottom: 4 },
  white: { color: "#fff", fontWeight: "700" },
  warn: { color: "#fbbf24", fontSize: 12, marginBottom: 8 },
  warnSpace: { height: 18 },
  error: { color: "#f87171", fontSize: 13, marginBottom: 8 },
  list: { maxHeight: 320, marginBottom: 8 },
  item: { flexDirection: "row", alignItems: "center", gap: 10, padding: 12, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.05)", marginBottom: 6 },
  itemChecked: { backgroundColor: "rgba(255,255,255,0.15)" },
  itemDisabled: { opacity: 0.5 },
  checkbox: { width: 18, height: 18, borderRadius: 4, borderWidth: 2, borderColor: "rgba(255,255,255,0.3)", alignItems: "center", justifyContent: "center" },
  checkboxChecked: { backgroundColor: "#f97316", borderColor: "#f97316" },
  checkmark: { color: "#fff", fontSize: 11, fontWeight: "800" },
  itemText: { color: "#fff", fontSize: 13, flex: 1 },
  itemTextDisabled: { color: "#9ca3af" },
  count: { color: "#9ca3af", fontSize: 13, marginBottom: 12 },
  actions: { marginTop: "auto" },
  row: { flexDirection: "row", gap: 10 },
  btnPrimary: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnPrimaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  btnSecondary: { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 12, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  btnSecondaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  disabled: { opacity: 0.6 },
});