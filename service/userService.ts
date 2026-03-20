import api from "../utils/api";

interface GetAllUsersParams {
  search?: string;
  page?: number;
  limit?: number;
}

export const getAllUsers = async ({
  search = "",
  page = 1,
  limit = 10,
}: GetAllUsersParams = {}) => {
  try {
    const response = await api.get("/api/user/", {
      params: {
        search,
        page,
        limit,
        role_id: 2,
        order_by: "id",
        order: "desc",
      },
    });
    return { success: true, data: response.data };
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Error fetching users.",
    };
  }
};

export const getUser = async (id: string | number) => {
  try {
    if (!id) throw new Error("User ID is required");
    const response = await api.get(`/api/user/${id}`);
    return { success: true, data: response.data };
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Error fetching user.",
    };
  }
};

export const addUser = async (formData: Record<string, any>) => {
  try {
    const response = await api.post("/api/auth/signup", formData);
    return { success: true, data: response.data };
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Error adding user.",
    };
  }
};

export const editUser = async (
  id: string | number,
  payload: Record<string, any>,
) => {
  try {
    const response = await api.put(`/api/user/${id}`, payload);
    return { success: true, data: response.data };
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Error updating user.",
    };
  }
};

export const changePassword = async (
  id: string | number,
  passwordData: { old_password: string; new_password: string },
) => {
  try {
    const response = await api.put(`/api/user/change-password/${id}`, {
      old_password: passwordData.old_password,
      new_password: passwordData.new_password,
    });
    return {
      success: true,
      data: response.data,
      message: response.data?.message || "Password changed successfully",
    };
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Error changing password.",
    };
  }
};

export const getUserParticipation = async (categoryId: string | number) => {
  try {
    const response = await api.get(
      `/api/participate-category/user/${categoryId}?is_payment=1`,
    );
    return { success: true, data: response.data };
  } catch (error: any) {
    return {
      success: false,
      message:
        error?.response?.data?.detail ||
        error?.response?.data?.message ||
        "Error fetching participation data",
    };
  }
};
