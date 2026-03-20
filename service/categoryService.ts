import api from "../utils/api";

export const categoryService = {
  async getAll() {
    try {
      const response = await api.get("/api/category/");
      return response.data;
    } catch {
      return [];
    }
  },

  async getParticipated(userId: string | number) {
    try {
      const response = await api.get(`/api/participate-category/${userId}`);
      return response.data;
    } catch {
      return [];
    }
  },

  async participateCategory(payload: { user_id: any; category_ids: number[] }) {
    try {
      const response = await api.post("/api/participate-category/", payload);
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        message:
          error?.response?.data?.message || "Failed to update categories",
      };
    }
  },

  async updateParticipation(id: number, payload: Record<string, any>) {
    try {
      const response = await api.put(
        `/api/participate-category/${id}`,
        payload,
      );
      return { success: true, data: response.data };
    } catch (error: any) {
      return {
        success: false,
        message: error?.response?.data?.message || "Failed to update",
      };
    }
  },
};
