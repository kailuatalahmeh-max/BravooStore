import { useRef, useState } from "react";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { uploadImage } from "../../utils/uploadImage";
import { ALLOWED_TYPES } from "../../utils/constants";
import styles from "./ImageUploadButton.module.css";

// أخطاء uploadImage التي لها ترجمة في itemForm
const KNOWN_ERRORS = ["invalidImageType", "imageTooLarge", "uploadFailed"];

// زر 📤: يختار صورة من الجهاز، يرفعها لـ Cloudinary، ويرجع الرابط عبر onUploaded(url)
export default function ImageUploadButton({ onUploaded }) {
  const { t } = useTranslation();
  const fileInput = useRef(null);
  const [uploading, setUploading] = useState(false);

  async function handleFileChange(e) {
    const file = e.target.files?.[0];
    e.target.value = ""; // نفس الملف يمكن اختياره مرة أخرى
    if (!file) return;

    setUploading(true);
    try {
      const url = await uploadImage(file);
      onUploaded(url);
      toast.success(t("itemForm.uploaded"));
    } catch (err) {
      // خطأ من سيرفرنا (التوقيع): نعرض رسالته. غير ذلك: رسالة مترجمة
      const message =
        err.response?.data?.message ||
        t(`itemForm.${KNOWN_ERRORS.includes(err.message) ? err.message : "uploadFailed"}`);
      toast.error(message);
    } finally {
      setUploading(false);
    }
  }

  const label = uploading ? t("itemForm.uploading") : t("itemForm.uploadImage");

  return (
    <>
      <input
        ref={fileInput}
        type="file"
        accept={ALLOWED_TYPES.join(",")}
        hidden
        onChange={handleFileChange}
      />
      <button
        type="button"
        className={styles.uploadBtn}
        onClick={() => fileInput.current?.click()}
        disabled={uploading}
        title={label}
        aria-label={label}
        aria-busy={uploading}
      >
        {uploading ? <span className={styles.spinner} /> : "📤"}
      </button>
    </>
  );
}
