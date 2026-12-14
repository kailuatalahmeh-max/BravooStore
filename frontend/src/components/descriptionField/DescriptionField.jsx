import { useId } from "react";
import { useTranslation } from "react-i18next";
import styles from "./DescriptionField.module.css";
import { ITEM_LIMITS } from "../../utils/constants";

// خانة وصف المنتج (اختيارية) مع عدّاد الأحرف. تُستخدم في إضافة وتعديل المنتج.
// inputClassName: نفس تنسيق باقي الحقول في الفورم
export default function DescriptionField({ value, onChange, inputClassName }) {
  const { t } = useTranslation();
  const counterId = useId();
  const max = ITEM_LIMITS.DESCRIPTION_MAX;
  const length = (value || "").length;
  const nearLimit = length >= max - 50;

  return (
    <label>
      {t("itemForm.description")}
      <textarea
        className={`${inputClassName} ${styles.textarea}`}
        rows={4}
        maxLength={max}
        placeholder={t("itemForm.descriptionPlaceholder")}
        aria-describedby={counterId}
        value={value || ""}
        onChange={(e) => onChange(e.target.value)}
      />
      <span
        id={counterId}
        className={`${styles.counter} ${nearLimit ? styles.counterNearLimit : ""}`}
      >
        {t("itemForm.descriptionCount", { count: length, max })}
      </span>
    </label>
  );
}
