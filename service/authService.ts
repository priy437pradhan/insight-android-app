import AsyncStorage from "@react-native-async-storage/async-storage";
import api from "../utils/api";
import { encodePayload } from "../utils/encodeUtil";

const login = async (payload: Record<string, any>) => {
  try {
    let requestPayload: Record<string, any> = {};

    if (!payload.provider) {
      requestPayload = {
        username: payload.username,
        password: payload.password,
      };
    } else if (payload.provider === "google") {
      requestPayload = {
        username: payload.username || payload.email,
        provider: "google",
        provider_user_id: payload.provider_user_id,
        email: payload.email,
        phone: payload.phone || "",
        name: payload.name,
        role_id: payload.role_id || 3,
      };
    }

    const res = await api.post("/api/auth/login", {
      data: encodePayload(requestPayload),
    });

    const raw = res.data;
    const token = raw?.token || raw?.access_token || raw?.data?.access_token;

    if (!token) throw new Error("Invalid login response");

    return { token, user: raw?.data || raw };
  } catch (error: any) {
    throw new Error(
      error.response?.data?.msg ||
        error.response?.data?.message ||
        error.message ||
        "Login failed",
    );
  }
};

const signup = async ({
  name,
  phone,
  email,
  password,
  role_id,
}: {
  name: string;
  phone: string;
  email: string;
  password: string;
  role_id: string;
}) => {
  try {
    const res = await api.post("/api/auth/signup", {
      name,
      phone,
      email,
      password,
      role_id,
    });
    return res.data;
  } catch (error: any) {
    throw new Error(error.response?.data?.message || "Signup failed");
  }
};

const saveSession = async ({ token, user }: { token: string; user: any }) => {
  await AsyncStorage.setItem("token", token);
  await AsyncStorage.setItem("insight2026_user", JSON.stringify(user));
};

const clearSession = async () => {
  await AsyncStorage.multiRemove(["token", "access_token", "insight2026_user"]);
};

export const authService = { login, signup, saveSession, clearSession };
