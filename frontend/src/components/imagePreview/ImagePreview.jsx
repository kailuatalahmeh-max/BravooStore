import { useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./ImagePreview.module.css";

const URL_REGEX = /^https?:\/\//i; // نفس شرط itemValidation

// الصورة تحت حقل الرابط. الضغط عليها يفتح الصورة كاملة في تبويب جديد.
// لا يظهر شيء إذا كان الحقل فارغاً أو ليس رابطاً بعد.
export default function ImagePreview({ url, alt }) {
  const { t } = useTranslation();
  // نحفظ الرابط الذي فشل، فإذا تغيّر الرابط نجرّب من جديد
  const [failedUrl, setFailedUrl] = useState(null);

  const cleanUrl = String(url || "").trim();
  if (!URL_REGEX.test(cleanUrl)) return null;

  if (failedUrl === cleanUrl) {
    return (
      <div className={styles.failed} role="alert">
        ⚠️ {t("itemForm.imageLoadFailed")}
      </div>
    );
  }

  return (
    <a
      href={cleanUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={styles.box}
      title={alt}
    >
      <img
        src={cleanUrl}
        alt={alt}
        className={styles.img}
        loading="lazy"
        referrerPolicy="no-referrer"
        onError={() => setFailedUrl(cleanUrl)}
      />
    </a>
  );
}
