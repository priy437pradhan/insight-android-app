import AsyncStorage from "@react-native-async-storage/async-storage";

const API = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";
const PROFILE_API_URL = `${API}/api/profile/`;

const getAuthHeaders = async (): Promise<Record<string, string>> => {
  const token =
    (await AsyncStorage.getItem("access_token")) ||
    (await AsyncStorage.getItem("accessToken")) ||
    (await AsyncStorage.getItem("token"));
  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

export const profileService = {
  async getByUser(id: string | number) {
    const headers = await getAuthHeaders();
    const res = await fetch(`${PROFILE_API_URL}${id}`, {
      method: "GET",
      headers,
    });
    if (res.status === 404) return null;
    return await res.json();
  },

  async create(payload: Record<string, any>) {
    const headers = await getAuthHeaders();
    const res = await fetch(PROFILE_API_URL, {
      method: "POST",
      headers,
      body: JSON.stringify(payload),
    });
    return await res.json();
  },

  async update(id: string | number, payload: Record<string, any>) {
    const headers = await getAuthHeaders();
    const res = await fetch(`${PROFILE_API_URL}${id}`, {
      method: "PUT",
      headers,
      body: JSON.stringify(payload),
    });
    return await res.json();
  },
};
