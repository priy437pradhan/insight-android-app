import AsyncStorage from "@react-native-async-storage/async-storage";
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";
import { getUser } from "../service/userService";

interface UserType {
  id: string | null;
  user_id: string | null;
  name: string;
  email: string;
  phone: string;
  role_id: number | null;
  profile_status: number;
  profile_image: string;
  is_payment: number;
  is_participate_category: number;
}

interface AuthContextType {
  user: UserType | null;
  isLoading: boolean;
  login: (response: any) => Promise<void>;
  logout: () => void;
  updateUser: (updates: Partial<UserType>) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const SESSION_KEY = "insight2026_user";

export const AuthProvider = ({ children }: { children: React.ReactNode }) => {
  const [user, setUser] = useState<UserType | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const normalizeUser = useCallback((raw: any): UserType | null => {
    if (!raw) return null;
    const source = raw.user || raw;
    return {
      id: source.id || source.user_id || null,
      user_id: source.user_id || source.id || null,
      name: source.name || "",
      email: source.email || "",
      phone: source.phone || "",
      role_id: source.role_id || null,
      profile_status: source.profile_status ?? 0,
      profile_image: source.profile_image || "",
      is_payment: source.is_payment ?? 0,
      is_participate_category: source.is_participate_category ?? 0,
    };
  }, []);

  // Load stored session on mount
  useEffect(() => {
    AsyncStorage.getItem(SESSION_KEY).then((stored) => {
      if (stored) setUser(normalizeUser(JSON.parse(stored)));
      setIsLoading(false);
    });
  }, [normalizeUser]);

  const login = useCallback(
    async (response: any) => {
      const normalized = normalizeUser(response);
      try {
        if (normalized?.id) {
          const res = await getUser(normalized.id);
          if (res?.success && res?.data) {
            const fullUser = normalizeUser(res.data.user || res.data);
            if (fullUser) {
              setUser(fullUser);
              await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(fullUser));
              return;
            }
          }
        }
      } catch (err) {
        console.error("Profile fetch after login failed", err);
      }
      // fallback
      setUser(normalized);
      await AsyncStorage.setItem(SESSION_KEY, JSON.stringify(normalized));
    },
    [normalizeUser]
  );

  const updateUser = useCallback(
    (updates: Partial<UserType>) => {
      setUser((prev) => {
        if (!prev) return prev;
        const updated = normalizeUser({ ...prev, ...updates });
        if (!updated) return prev;
        if (prev.is_payment === 1) updated.is_payment = 1;
        AsyncStorage.setItem(SESSION_KEY, JSON.stringify(updated));
        return updated;
      });
    },
    [normalizeUser]
  );

  const logout = useCallback(async () => {
    setUser(null);
    await AsyncStorage.multiRemove([SESSION_KEY, "token", "access_token"]);
    // navigate to home — handled in the screen via useEffect watching user
  }, []);

  const value = useMemo(
    () => ({ user, isLoading, login, logout, updateUser }),
    [user, isLoading, login, logout, updateUser]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
};