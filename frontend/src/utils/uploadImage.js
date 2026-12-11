import { useUploadStore } from "../store/useUploadStore";
import { ALLOWED_TYPES, MAX_SIZE } from "./constants.js"; // نفس القيم في الـ backend

export async function uploadImage(file) {
  // 0) فحص قبل ما نضيع وقت على الرفع
  if (!ALLOWED_TYPES.includes(file.type)) throw new Error("invalidImageType");
  if (file.size > MAX_SIZE) throw new Error("imageTooLarge");

  // 1) نطلب التوقيع من سيرفرنا
  const { timestamp, signature, folder, apiKey, cloudName } =
    await useUploadStore.getState().getSignature();

  // 2) نرفع الملف لـ Cloudinary مباشرة
  const formData = new FormData();
  formData.append("file", file);
  formData.append("api_key", apiKey);
  formData.append("timestamp", timestamp);
  formData.append("signature", signature);
  formData.append("folder", folder); // لازم نفس الـ folder اللي انوقّع

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    { method: "POST", body: formData },
  );
  if (!res.ok) throw new Error("uploadFailed");

  // 3) نرجع الرابط
  const data = await res.json();
  return data.secure_url;
}
