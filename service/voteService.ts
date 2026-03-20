import { getAuthHeaders } from "./http";

const BASE_URL = process.env.EXPO_PUBLIC_API_BASE_URL ?? "";

export const voteService = {
  async getParticipantsByCategory(
    categoryId: number | string,
    isPayment = 1,
    isNominated = 1,
  ) {
    const headers = await getAuthHeaders();
    const res = await fetch(
      `${BASE_URL}/api/participate-category/user/${categoryId}?is_payment=1&is_nominated=${isNominated}`,
      { method: "GET", headers },
    );
    const data = await res.json();
    if (!res.ok)
      throw new Error(data?.message || "Failed to fetch participants");
    return data;
  },

  async vote(categoryId: number | string, participateUserId: number | string) {
    if (!categoryId || !participateUserId)
      throw new Error("category_id and participate_user_id required");
    const headers = await getAuthHeaders();
    const res = await fetch(
      `${BASE_URL}/api/vote/${categoryId}/${participateUserId}`,
      { method: "POST", headers, body: JSON.stringify({}) },
    );
    const data = await res.json();
    if (!res.ok) throw data;
    return data;
  },

  async getVoteStatus(categoryId: number | string) {
    try {
      const headers = await getAuthHeaders();
      const res = await fetch(`${BASE_URL}/api/vote/status/${categoryId}`, {
        method: "GET",
        headers,
      });
      const data = await res.json();
      if (!res.ok) return null;
      return data;
    } catch {
      return null;
    }
  },
};
