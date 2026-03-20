import AsyncStorage from "@react-native-async-storage/async-storage";
import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { authService } from "../service/authService";

export default function LoginPage() {
  const { login } = useAuth();
  const router    = useRouter();
  const [isSignIn, setIsSignIn] = useState(true);
  const [loading, setLoading]   = useState(false);
  const [error, setError]       = useState("");
  const [form, setForm] = useState({ name: "", email: "", password: "" });

  const set = (key: string) => (val: string) =>
    setForm(p => ({ ...p, [key]: val }));

  const onSubmit = async () => {
    setLoading(true); setError("");
    try {
      let result;
      if (isSignIn) {
        result = await authService.login({ username: form.email, password: form.password });
      } else {
        result = await authService.signup({ name: form.name, email: form.email, phone: "", password: form.password, role_id: "2" });
      }
      await AsyncStorage.setItem("token", result.token);
      await login(result.user);
      router.replace("/");
    } catch (err: any) {
      setError(err.message || "Authentication failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView style={s.root} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <ScrollView contentContainerStyle={s.scroll} keyboardShouldPersistTaps="handled">
        <View style={s.card}>
          <Text style={s.title}>{isSignIn ? "Welcome Back" : "Create Account"}</Text>
          <Text style={s.sub}>{isSignIn ? "Sign in to continue" : "Sign up to get started"}</Text>

          {error ? <View style={s.errorBox}><Text style={s.errorText}>{error}</Text></View> : null}

          {!isSignIn && (
            <>
              <Text style={s.label}>Name</Text>
              <TextInput style={s.input} value={form.name} onChangeText={set("name")} placeholder="Your name" placeholderTextColor="#6b7280" autoCapitalize="words" />
            </>
          )}

          <Text style={s.label}>Email</Text>
          <TextInput style={s.input} value={form.email} onChangeText={set("email")} placeholder="email@example.com" placeholderTextColor="#6b7280" keyboardType="email-address" autoCapitalize="none" />

          <Text style={s.label}>Password</Text>
          <TextInput style={s.input} value={form.password} onChangeText={set("password")} placeholder="••••••••" placeholderTextColor="#6b7280" secureTextEntry />

          <TouchableOpacity onPress={onSubmit} disabled={loading} style={[s.btn, loading && s.btnDisabled]} activeOpacity={0.85}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={s.btnText}>{isSignIn ? "Sign In" : "Create Account"}</Text>}
          </TouchableOpacity>

          <TouchableOpacity onPress={() => { setIsSignIn(p => !p); setError(""); }} style={s.toggle} activeOpacity={0.7}>
            <Text style={s.toggleText}>
              {isSignIn ? "Don't have an account? " : "Already have an account? "}
              <Text style={s.toggleLink}>{isSignIn ? "Sign Up" : "Sign In"}</Text>
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const s = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#0a0a14" },
  scroll: { flexGrow: 1, justifyContent: "center", padding: 24 },
  card: { backgroundColor: "#0f172a", borderRadius: 24, borderWidth: 1, borderColor: "rgba(255,255,255,0.1)", padding: 28 },
  title: { color: "#fff", fontSize: 26, fontWeight: "900", textAlign: "center", marginBottom: 6 },
  sub: { color: "#9ca3af", fontSize: 14, textAlign: "center", marginBottom: 24 },
  errorBox: { backgroundColor: "rgba(239,68,68,0.1)", borderWidth: 1, borderColor: "rgba(239,68,68,0.3)", borderRadius: 10, padding: 12, marginBottom: 16 },
  errorText: { color: "#f87171", fontSize: 13 },
  label: { color: "#9ca3af", fontSize: 13, marginBottom: 6, marginTop: 14 },
  input: { backgroundColor: "rgba(255,255,255,0.06)", borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", borderRadius: 12, paddingHorizontal: 14, paddingVertical: 13, color: "#fff", fontSize: 15 },
  btn: { backgroundColor: "#f97316", borderRadius: 14, paddingVertical: 16, alignItems: "center", marginTop: 24 },
  btnDisabled: { opacity: 0.6 },
  btnText: { color: "#fff", fontWeight: "800", fontSize: 15 },
  toggle: { marginTop: 20, alignItems: "center" },
  toggleText: { color: "#9ca3af", fontSize: 14 },
  toggleLink: { color: "#f97316", fontWeight: "700" },
});