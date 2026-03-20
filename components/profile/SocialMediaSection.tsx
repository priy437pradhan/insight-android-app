import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";
import {
    ActivityIndicator,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { profileService } from "../../service/profileService";

interface Props {
  onComplete?: (data: any) => void;
}

const EMPTY = { insta_url: "", fb_url: "", youtube_url: "" };

export default function SocialMediaSection({ onComplete }: Props) {
  const { user } = useAuth();
  // coerce to string so it always satisfies string | number
  const userId = String(user?.user_id ?? user?.id ?? "");

  const [social, setSocial]         = useState(EMPTY);
  const [hasProfile, setHasProfile] = useState(false);
  const [isEditing, setIsEditing]   = useState(false);
  const [loading, setLoading]       = useState(false);
  const [error, setError]           = useState("");
  const [success, setSuccess]       = useState("");

  useEffect(() => {
    if (!userId) return;
    const loadProfile = async () => {
      try {
        const profile = await profileService.getByUser(userId);
        if (!profile) { setHasProfile(false); setSocial(EMPTY); return; }
        setHasProfile(true);
        setSocial({
          insta_url:   profile.insta_url   || "",
          fb_url:      profile.fb_url      || "",
          youtube_url: profile.youtube_url || "",
        });
      } catch {
        setHasProfile(false); setSocial(EMPTY);
      }
    };
    loadProfile();
  }, [userId]); // loadProfile is defined inside effect — no missing dep warning

  const handleChange = (key: keyof typeof EMPTY, value: string) => {
    if (!isEditing) return;
    setSocial(p => ({ ...p, [key]: value }));
    setError(""); setSuccess("");
  };

  const handleSave = async () => {
    const hasAny = social.insta_url.trim() || social.fb_url.trim() || social.youtube_url.trim();
    if (!hasAny) { setError("Please add at least one social media link"); return; }
    try {
      setLoading(true); setError("");
      const payload = { user_id: userId, insta_url: social.insta_url.trim(), fb_url: social.fb_url.trim(), youtube_url: social.youtube_url.trim() };
      if (!hasProfile) { await profileService.create(payload); }
      else             { await profileService.update(userId, payload); }
      await AsyncStorage.setItem(`socialProfile_${userId}`, JSON.stringify(payload));
      setHasProfile(true); setIsEditing(false);
      setSuccess("Social profile saved ✓");
      onComplete?.(payload);
      setTimeout(() => setSuccess(""), 3000);
    } catch {
      setError("Failed to save social profile");
    } finally {
      setLoading(false);
    }
  };

  const handleClear = () => { setSocial(EMPTY); setError(""); setSuccess(""); };

  return (
    <View style={s.card}>
      <Text style={s.title}>Social Media Details</Text>

      <TextInput
        style={s.input}
        value={social.insta_url}
        onFocus={() => !isEditing && setIsEditing(true)}
        onChangeText={v => handleChange("insta_url", v)}
        placeholder="Instagram profile link"
        placeholderTextColor="#6b7280"
        editable={isEditing}
        autoCapitalize="none"
        keyboardType="url"
      />
      <TextInput
        style={s.input}
        value={social.fb_url}
        onFocus={() => !isEditing && setIsEditing(true)}
        onChangeText={v => handleChange("fb_url", v)}
        placeholder="Facebook profile link"
        placeholderTextColor="#6b7280"
        editable={isEditing}
        autoCapitalize="none"
        keyboardType="url"
      />
      <TextInput
        style={s.input}
        value={social.youtube_url}
        onFocus={() => !isEditing && setIsEditing(true)}
        onChangeText={v => handleChange("youtube_url", v)}
        placeholder="YouTube channel link"
        placeholderTextColor="#6b7280"
        editable={isEditing}
        autoCapitalize="none"
        keyboardType="url"
      />

      {error   ? <Text style={s.error}>{error}</Text>   : null}
      {success ? <Text style={s.success}>{success}</Text> : null}

      <View style={s.actions}>
        {!isEditing ? (
          <TouchableOpacity onPress={() => setIsEditing(true)} style={s.btnPrimary} activeOpacity={0.85}>
            <Text style={s.btnPrimaryText}>{hasProfile ? "Edit Social Links" : "Add Social Links"}</Text>
          </TouchableOpacity>
        ) : (
          <View style={s.row}>
            <TouchableOpacity onPress={handleSave} disabled={loading} style={[s.btnPrimary, { flex: 1 }, loading && s.disabled]} activeOpacity={0.85}>
              {loading
                ? <ActivityIndicator color="#fff" size="small" />
                : <Text style={s.btnPrimaryText}>💾  Save</Text>}
            </TouchableOpacity>
            <TouchableOpacity onPress={handleClear} style={[s.btnSecondary, { flex: 1 }]} activeOpacity={0.85}>
              <Text style={s.btnSecondaryText}>✕  Clear</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  card: { backgroundColor: "#0f172a", borderRadius: 20, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", padding: 20, flex: 1 },
  title: { color: "#fff", fontSize: 18, fontWeight: "800", marginBottom: 14 },
  input: { backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.15)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 12, color: "#fff", fontSize: 14, marginBottom: 10 },
  error:   { color: "#f87171", fontSize: 12, marginBottom: 6 },
  success: { color: "#34d399", fontSize: 12, marginBottom: 6 },
  actions: { marginTop: 16 },
  row: { flexDirection: "row", gap: 10 },
  btnPrimary: { backgroundColor: "#f97316", borderRadius: 12, paddingVertical: 14, alignItems: "center" },
  btnPrimaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  btnSecondary: { backgroundColor: "rgba(255,255,255,0.1)", borderRadius: 12, paddingVertical: 14, alignItems: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.1)" },
  btnSecondaryText: { color: "#fff", fontWeight: "700", fontSize: 14 },
  disabled: { opacity: 0.6 },
});