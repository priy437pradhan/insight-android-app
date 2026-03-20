import AsyncStorage from "@react-native-async-storage/async-storage";

export const getAuthHeaders = async (): Promise<Record<string, string>> => {
  const token =
    (await AsyncStorage.getItem("access_token")) ||
    (await AsyncStorage.getItem("accessToken")) ||
    (await AsyncStorage.getItem("token"));

  return {
    "Content-Type": "application/json",
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};
