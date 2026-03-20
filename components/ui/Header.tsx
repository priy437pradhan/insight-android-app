import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Google from "expo-auth-session/providers/google";
import { usePathname, useRouter } from "expo-router";
import * as WebBrowser from "expo-web-browser";
import { useRef, useState } from "react";
import {
    Animated,
    Modal,
    Platform,
    Pressable,
    ScrollView,
    StatusBar,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import { useAuth } from "../../context/AuthContext";
import { authService } from "../../service/authService";

// Required for Google Auth
WebBrowser.maybeCompleteAuthSession();

// import Logo from "../../assets/images/Log-2026.png";

const PUBLIC_NAV = [
  { label: "Home",          route: "/" },
  { label: "Rules",         route: "/RulePage" },
  { label: "Categories",    route: "/catagories" },
  { label: "AI Shortfilms", route: "/ai-shortfilms" },
];
const ADMIN_NAV = [
  { label: "Manage Categories", route: "/admin/categories", icon: "🛡️" },
  { label: "Coupon",            route: "/admin/coupon",     icon: "🛡️" },
  { label: "Admin Film Page",   route: "/admin/adminfilmpage", icon: "🛡️" },
  { label: "User Details",      route: "/admin/users",      icon: "👤" },
  { label: "Payment Details",   route: "/admin/payments",   icon: "💳" },
];

export const HEADER_HEIGHT = 60;
const STATUS_BAR_H =
  Platform.OS === "android" ? (StatusBar.currentHeight ?? 24) : 0;
const DRAWER_TOP = STATUS_BAR_H + HEADER_HEIGHT + 8;

export default function Header() {
  const { user, login, logout } = useAuth();
  const router   = useRouter();
  const pathname = usePathname();

  const [menuOpen, setMenuOpen]         = useState(false);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [googleLoading, setGoogleLoading]   = useState(false);
  const [loginError, setLoginError]         = useState("");

  const anim = useRef(new Animated.Value(0)).current;

  // ── Google Auth setup ──────────────────────────────────────────────────────
  const [request, response, promptAsync] = Google.useAuthRequest({
    clientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID,
    androidClientId: process.env.EXPO_PUBLIC_GOOGLE_CLIENT_ID,
  });

  // Handle Google response
  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    setLoginError("");
    try {
      const result = await promptAsync();
      if (result?.type === "success") {
        const { authentication } = result;
        // Get user info from Google
        const userInfoRes = await fetch(
          "https://www.googleapis.com/userinfo/v2/me",
          { headers: { Authorization: `Bearer ${authentication?.accessToken}` } }
        );
        const googleUser = await userInfoRes.json();

        // Login with backend
        const backendResult = await authService.login({
          username: googleUser.email,
          provider: "google",
          provider_user_id: googleUser.id,
          email: googleUser.email,
          name: googleUser.name,
          role_id: 3,
        });

        await AsyncStorage.setItem("token", backendResult.token);
        await login(backendResult.user);
        setLoginModalOpen(false);
        router.replace("/");
      }
    } catch (err: any) {
      setLoginError(err.message || "Google sign-in failed");
    } finally {
      setGoogleLoading(false);
    }
  };

  // ── Drawer animation ───────────────────────────────────────────────────────
  const open = () => {
    setMenuOpen(true);
    Animated.spring(anim, { toValue: 1, tension: 120, friction: 14, useNativeDriver: true }).start();
  };
  const close = () => {
    Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => setMenuOpen(false));
  };
  const toggle = () => (menuOpen ? close() : open());

  const navigate = (route: string) => {
    close();
    setTimeout(() => router.push(route as any), 220);
  };

  const handleLogout = () => { logout(); close(); };

  const getUserName  = () => user?.name  ?? "User";
  const getUserEmail = () => user?.email ?? "";
  const getInitials  = () => {
    const parts = getUserName().trim().split(" ");
    return parts.length === 1
      ? parts[0][0].toUpperCase()
      : (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  };
  const isActive = (route: string) => pathname === route;

  // Animated values
  const topRot  = anim.interpolate({ inputRange: [0,1], outputRange: ["0deg",  "45deg"]  });
  const topY    = anim.interpolate({ inputRange: [0,1], outputRange: [0, 8]               });
  const midOp   = anim.interpolate({ inputRange: [0,1], outputRange: [1, 0]               });
  const midSc   = anim.interpolate({ inputRange: [0,1], outputRange: [1, 0]               });
  const botRot  = anim.interpolate({ inputRange: [0,1], outputRange: ["0deg", "-45deg"]   });
  const botY    = anim.interpolate({ inputRange: [0,1], outputRange: [0, -8]              });
  const drawerY = anim.interpolate({ inputRange: [0,1], outputRange: [-16, 0]             });
  const bgOp    = anim.interpolate({ inputRange: [0,1], outputRange: [0, 0.72]            });

  return (
    <>
      <StatusBar backgroundColor="#000000" barStyle="light-content" translucent={false} />

      {/* ── Header bar ── */}
      <View style={styles.header}>
        {/* Logo */}
        <TouchableOpacity onPress={() => router.push("/")} activeOpacity={0.8}>
          {/* swap to: <Image source={require("../../assets/images/Log-2026.png")} style={styles.logo} resizeMode="contain" /> */}
          <Text style={styles.logoText}>INSIGHT 2026</Text>
        </TouchableOpacity>

        <View style={styles.headerRight}>
          {/* Login button when not logged in */}
          {!user && (
            <TouchableOpacity
              onPress={() => setLoginModalOpen(true)}
              style={styles.loginHeaderBtn}
              activeOpacity={0.85}
            >
              <Text style={styles.loginHeaderBtnText}>Login</Text>
            </TouchableOpacity>
          )}

          {/* Hamburger */}
          <TouchableOpacity
            onPress={toggle}
            activeOpacity={1}
            style={styles.iconBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          >
            <View style={styles.iconWrap}>
              <Animated.View style={[styles.bar, { transform: [{ translateY: topY }, { rotate: topRot }] }]} />
              <Animated.View style={[styles.bar, { opacity: midOp, transform: [{ scaleX: midSc }] }]} />
              <Animated.View style={[styles.bar, { transform: [{ translateY: botY }, { rotate: botRot }] }]} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Google Login Modal ── */}
      <Modal
        visible={loginModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLoginModalOpen(false)}
      >
        <Pressable style={styles.loginBackdrop} onPress={() => setLoginModalOpen(false)}>
          <View style={styles.loginCard} onStartShouldSetResponder={() => true}>
            {/* Header */}
            <Text style={styles.loginTitle}>Welcome to Insight 2026</Text>
            <Text style={styles.loginSub}>Sign in to vote and participate</Text>

            {loginError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{loginError}</Text>
              </View>
            ) : null}

            {/* Google Sign In Button */}
            <TouchableOpacity
              onPress={handleGoogleLogin}
              disabled={googleLoading || !request}
              style={[styles.googleBtn, (googleLoading || !request) && styles.googleBtnDisabled]}
              activeOpacity={0.85}
            >
              <Text style={styles.googleIcon}>G</Text>
              <Text style={styles.googleBtnText}>
                {googleLoading ? "Signing in..." : "Continue with Google"}
              </Text>
            </TouchableOpacity>

            <Text style={styles.loginNote}>
              No shortlist? No worries — 100% refund.
            </Text>

            <TouchableOpacity
              onPress={() => setLoginModalOpen(false)}
              style={styles.closeBtn}
              activeOpacity={0.7}
            >
              <Text style={styles.closeBtnText}>✕</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      </Modal>

      {/* ── Nav Drawer ── */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="none"
        statusBarTranslucent
        onRequestClose={close}
      >
        <Pressable
          style={[styles.backdropHit, { top: STATUS_BAR_H + HEADER_HEIGHT }]}
          onPress={close}
        >
          <Animated.View style={[StyleSheet.absoluteFill, styles.backdropFill, { opacity: bgOp }]} />
        </Pressable>

        <Animated.View
          style={[styles.drawer, { top: DRAWER_TOP, opacity: anim, transform: [{ translateY: drawerY }] }]}
          pointerEvents={menuOpen ? "box-none" : "none"}
        >
          <ScrollView showsVerticalScrollIndicator={false} bounces={false} contentContainerStyle={styles.drawerScroll}>

            {/* User card if logged in */}
            {user && (
              <View style={styles.userCard}>
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>{getInitials()}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.userName}  numberOfLines={1}>{getUserName()}</Text>
                  <Text style={styles.userEmail} numberOfLines={1}>{getUserEmail()}</Text>
                </View>
              </View>
            )}

            {/* Public nav */}
            {PUBLIC_NAV.map((item) => (
              <TouchableOpacity
                key={item.route}
                onPress={() => navigate(item.route)}
                style={[styles.navItem, isActive(item.route) && styles.navItemActive]}
                activeOpacity={0.75}
              >
                <Text style={[styles.navText, isActive(item.route) && styles.navTextActive]}>
                  {item.label}
                </Text>
              </TouchableOpacity>
            ))}

            {/* Vote (logged in only) */}
            {user && (
              <TouchableOpacity
                onPress={() => navigate("/vote")}
                style={[styles.navItem, isActive("/vote") && styles.navItemActive]}
                activeOpacity={0.75}
              >
                <Text style={[styles.navText, isActive("/vote") && styles.navTextActive]}>Vote</Text>
              </TouchableOpacity>
            )}

            {/* Profile (creator) */}
            {user && Number(user.role_id) === 2 && (
              <TouchableOpacity onPress={() => navigate("/profile")} style={styles.navItem} activeOpacity={0.75}>
                <Text style={styles.navText}>👤  View Profile</Text>
              </TouchableOpacity>
            )}

            {/* Admin links */}
            {user && Number(user.role_id) === 1 && (
              <>
                <View style={styles.divider} />
                {ADMIN_NAV.map((item) => (
                  <TouchableOpacity key={item.route} onPress={() => navigate(item.route)} style={styles.navItem} activeOpacity={0.75}>
                    <Text style={styles.navText}>{item.icon}  {item.label}</Text>
                  </TouchableOpacity>
                ))}
              </>
            )}

            {/* Login button in drawer when not logged in */}
            {!user && (
              <>
                <View style={styles.divider} />
                <TouchableOpacity
                  onPress={() => { close(); setTimeout(() => setLoginModalOpen(true), 300); }}
                  style={styles.drawerLoginBtn}
                  activeOpacity={0.85}
                >
                  <Text style={styles.drawerLoginBtnText}>🔐  Login to Vote</Text>
                </TouchableOpacity>
              </>
            )}

            {/* Sign out */}
            {user && (
              <>
                <View style={styles.divider} />
                <TouchableOpacity onPress={handleLogout} style={styles.signOutBtn} activeOpacity={0.75}>
                  <Text style={styles.signOutText}>🚪  Sign Out</Text>
                </TouchableOpacity>
              </>
            )}

          </ScrollView>
        </Animated.View>

        {/* X button inside modal */}
        <TouchableOpacity
          onPress={close}
          activeOpacity={0.7}
          style={[styles.modalClose, { top: STATUS_BAR_H + (HEADER_HEIGHT / 2) - 18 }]}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <View style={styles.iconWrap}>
            <Animated.View style={[styles.bar, { transform: [{ translateY: topY }, { rotate: topRot }] }]} />
            <Animated.View style={[styles.bar, { opacity: midOp, transform: [{ scaleX: midSc }] }]} />
            <Animated.View style={[styles.bar, { transform: [{ translateY: botY }, { rotate: botRot }] }]} />
          </View>
        </TouchableOpacity>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  header: {
    height: HEADER_HEIGHT,
    backgroundColor: "#000000",
    borderBottomWidth: 1,
    borderBottomColor: "rgba(249,115,22,0.35)",
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    zIndex: 100,
    elevation: 100,
  },
  logoText: {
    color: "#f97316",
    fontWeight: "900",
    fontSize: 16,
    letterSpacing: 1,
  },
  logo: { width: 120, height: 36 },
  headerRight: { flexDirection: "row", alignItems: "center", gap: 10 },

  loginHeaderBtn: {
    backgroundColor: "#f97316",
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
  },
  loginHeaderBtnText: { color: "#fff", fontWeight: "700", fontSize: 13 },

  iconBtn:  { padding: 6 },
  iconWrap: { width: 24, height: 18, justifyContent: "space-between" },
  bar: { height: 2.5, width: 24, backgroundColor: "#f97316", borderRadius: 2 },

  backdropHit: { position: "absolute", left: 0, right: 0, bottom: 0 },
  backdropFill: { backgroundColor: "#000000" },

  drawer: {
    position: "absolute",
    left: 12, right: 12,
    maxHeight: "75%",
    backgroundColor: "rgba(12,14,28,0.98)",
    borderRadius: 20,
    borderWidth: 1,
    borderColor: "rgba(249,115,22,0.3)",
    overflow: "hidden",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.6,
    shadowRadius: 24,
    elevation: 20,
  },
  drawerScroll: { padding: 10, gap: 6 },

  modalClose: {
    position: "absolute",
    right: 16,
    width: 36, height: 36,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },

  userCard: {
    flexDirection: "row", alignItems: "center", gap: 14,
    backgroundColor: "#f97316", borderRadius: 14,
    padding: 14, marginBottom: 6,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.25)",
    alignItems: "center", justifyContent: "center",
  },
  avatarText: { color: "#fff", fontWeight: "800", fontSize: 17 },
  userName:   { color: "#fff", fontWeight: "700", fontSize: 14 },
  userEmail:  { color: "rgba(255,255,255,0.8)", fontSize: 12 },

  navItem: {
    paddingVertical: 13, paddingHorizontal: 14,
    borderRadius: 12, backgroundColor: "rgba(255,255,255,0.04)",
  },
  navItemActive: { backgroundColor: "#f97316" },
  navText:       { color: "#d1d5db", fontWeight: "600", fontSize: 15 },
  navTextActive: { color: "#ffffff" },

  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.08)", marginVertical: 4 },

  drawerLoginBtn: {
    paddingVertical: 13, paddingHorizontal: 14,
    borderRadius: 12, backgroundColor: "#f97316",
    alignItems: "center",
  },
  drawerLoginBtnText: { color: "#fff", fontWeight: "800", fontSize: 15 },

  signOutBtn: {
    paddingVertical: 13, paddingHorizontal: 14,
    borderRadius: 12, backgroundColor: "rgba(239,68,68,0.12)",
  },
  signOutText: { color: "#f87171", fontWeight: "600", fontSize: 15 },

  // ── Login Modal ──
  loginBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.85)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  loginCard: {
    width: "100%",
    maxWidth: 360,
    backgroundColor: "#0f172a",
    borderRadius: 24,
    borderWidth: 1,
    borderColor: "rgba(249,115,22,0.3)",
    padding: 28,
    alignItems: "center",
  },
  loginTitle: { color: "#fff", fontSize: 22, fontWeight: "900", textAlign: "center", marginBottom: 6 },
  loginSub:   { color: "#9ca3af", fontSize: 14, textAlign: "center", marginBottom: 24 },
  errorBox: {
    backgroundColor: "rgba(239,68,68,0.1)",
    borderWidth: 1, borderColor: "rgba(239,68,68,0.3)",
    borderRadius: 10, padding: 12, marginBottom: 16, width: "100%",
  },
  errorText: { color: "#f87171", fontSize: 13, textAlign: "center" },
  googleBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    width: "100%",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#ffffff",
    marginBottom: 16,
  },
  googleBtnDisabled: { opacity: 0.6 },
  googleIcon: { color: "#4285F4", fontWeight: "900", fontSize: 18 },
  googleBtnText: { color: "#1f2937", fontWeight: "700", fontSize: 15 },
  loginNote: { color: "#6ee7b7", fontSize: 12, textAlign: "center", marginBottom: 8 },
  closeBtn: { position: "absolute", top: 14, right: 14, padding: 6 },
  closeBtnText: { color: "#9ca3af", fontSize: 18, fontWeight: "700" },
});