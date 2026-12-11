import { create } from "zustand";
import axiosAdmin from "../utils/axiosAdmin";
const apiUrl = import.meta.env.VITE_API_URL;

export const useUploadStore = create(() => ({
  // GET /api/upload/signature (admin, moderator, super_admin)
  // يرجع: { timestamp, signature, folder, apiKey, cloudName }
  // عند الخطأ يرمي الخطأ (err.response?.data?.message) ليوقف الرفع
  getSignature: async () => {
    const response = await axiosAdmin.get(`${apiUrl}/api/upload/signature`);
    const { timestamp, signature, folder, apiKey, cloudName } = response.data;
    return { timestamp, signature, folder, apiKey, cloudName };
  },
}));
