import api from "../utils/api";

export const couponService = {
  async verifyCoupon(code: string) {
    try {
      const response = await api.get(`/api/coupon/verify/${code}`);
      return response.data;
    } catch (error: any) {
      throw new Error(error?.response?.data?.message || "Invalid coupon code");
    }
  },
};
