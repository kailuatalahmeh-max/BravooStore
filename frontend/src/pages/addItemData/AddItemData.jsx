import { useState } from "react";
import styles from "./AddItemData.module.css";
import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useContext } from "react";
import { validateItem, hasErrors } from "../../validation/itemValidation";
import { ItemContext } from "../../context/ItemContext";
import ImageUploadButton from "../../components/imageUploadButton/ImageUploadButton";
import ImagePreview from "../../components/imagePreview/ImagePreview";
import DescriptionField from "../../components/descriptionField/DescriptionField";
import UnitsPerPackageField from "../../components/unitsPerPackageField/UnitsPerPackageField";
import VariantsEditor from "../../components/variantsEditor/VariantsEditor";
import {
  emptyVariantForm,
  validateVariantForm,
  variantsPayload,
} from "../../utils/variantForm";
import { useAuthStore } from "../../store/useAuthStore";
import { useAdminStore } from "../../store/useAdminStore";
import { confirmDialog } from "../../store/useConfirmStore";

import { useItemImages } from "../../hooks/useItemImages";

import { cleanUrl } from "../../utils/urlHelpers";

export default function AddItemData() {
  const { t } = useTranslation();
  const { setItemsData } = useContext(ItemContext);
  const { role } = useAuthStore();
  const addItem = useAdminStore((state) => state.addItem);

  /*----STATES---- */
  const [formInputData, setFormInputData] = useState({
    images: [{ imageURL: "" }],
    itemName: "",
    itemDescription: "",
    itemPrice: "",
    itemQuantity: "",
    unitsPerPackage: "1",
  });

  // Options and variants (color, size...): off = a product with one price
  const [variantForm, setVariantForm] = useState(emptyVariantForm);

  /*<----STATES----> */

  const withVariants = variantForm.enabled;
  const errors = validateItem(formInputData, { withVariants });
  const isInvalid =
    hasErrors(errors) || validateVariantForm(variantForm) !== null;

  const { handleAddImageField, handleRemoveImageField, handleImageChange } =
    useItemImages(formInputData, setFormInputData);

  /*----handleFunction---- */

  function handleSubmit(e) {
    e.preventDefault();

    const allowedRoles = ["admin", "moderator", "super_admin"];

    if (!allowedRoles.includes(role)) {
      toast.error(t("common.noPermission"));
      return;
    }

    // نتحقق من البيانات أولاً، ثم نسأل للتأكيد
    const cleanedImages = formInputData.images
      .map((img) => ({ imageURL: cleanUrl(img.imageURL) }))
      .filter((img) => img.imageURL.length > 0);

    // حماية إضافية: الزر معطّل أصلاً، بس احتياطاً
    if (isInvalid) return;

    const finalData = {
      ...formInputData,
      images: cleanedImages,
      imageURL: cleanedImages[0].imageURL,
    };

    confirmDialog({
      title: t("itemForm.confirmAddTitle"),
      message: t("itemForm.confirmAddMessage", {
        name: finalData.itemName.trim(),
      }),
      confirmText: t("itemForm.confirmAddButton"),
      variant: "success",
      onConfirm: () =>
        addItem({
          formInputData: finalData,
          variantData: withVariants ? variantsPayload(variantForm) : null,
          resetVariants: () => setVariantForm(emptyVariantForm()),
          setFormInputData: setFormInputData,
          setItemsData: setItemsData,
        }),
    });
  }
  /*<----handleFunction----> */

  return (
    <div className={styles.bodyPage}>
      <form
        className={styles.inputForm}
        onSubmit={(e) => {
          handleSubmit(e);
        }}
      >
        <h2 className={styles.formTitle}>{t("itemForm.addTitle")}</h2>
        <hr className={styles.hrAnderFormTitle} />
        <div className={styles.imagesSection}>
          <label className={styles.labelImageLink}>
            {t("itemForm.imageLinks")}
          </label>
          {formInputData.images.map((img, index) => (
            <div key={index} className={styles.imageItem}>
              <div className={styles.imageInputRow}>
                <input
                  type="text"
                  placeholder={t("itemForm.imageN", { n: index + 1 })}
                  className={styles.input}
                  value={img.imageURL}
                  onChange={(e) => handleImageChange(index, e.target.value)}
                />
                <ImageUploadButton
                  onUploaded={(url) => handleImageChange(index, url)}
                />

                {formInputData.images.length > 1 && (
                  <button
                    type="button"
                    className={styles.removeImageBtn}
                    onClick={() => handleRemoveImageField(index)}
                  >
                    ✕
                  </button>
                )}
              </div>
              <ImagePreview
                url={img.imageURL}
                alt={t("itemForm.imageN", { n: index + 1 })}
              />
            </div>
          ))}
          <button
            type="button"
            className={styles.addImageBtn}
            onClick={handleAddImageField}
          >
            {t("itemForm.addImage")}
          </button>
        </div>
        <label>
          {t("itemForm.name")}
          <input
            type="text"
            required
            placeholder={t("itemForm.namePlaceholder")}
            className={styles.input}
            value={formInputData.itemName}
            onChange={(e) => {
              setFormInputData((p) => {
                return { ...p, itemName: e.target.value };
              });
            }}
          />
        </label>
        <DescriptionField
          inputClassName={styles.input}
          value={formInputData.itemDescription}
          onChange={(value) =>
            setFormInputData((p) => ({ ...p, itemDescription: value }))
          }
        />
        <VariantsEditor
          inputClassName={styles.input}
          value={variantForm}
          onChange={setVariantForm}
        />
        {/* With variants, each variant has its own price and stock */}
        {!withVariants && (
          <>
            <label>
              {t("itemForm.price")}
              <input
                type="number"
                lang="en" // أرقام إنجليزية (0-9) حتى في العربية
                required
                placeholder={t("itemForm.pricePlaceholder")}
                step="any"
                className={styles.input}
                value={formInputData.itemPrice}
                onChange={(e) => {
                  setFormInputData((p) => {
                    return { ...p, itemPrice: e.target.value };
                  });
                }}
              />
            </label>
            <label>
              {t("itemForm.quantity")}
              <input
                type="number"
                lang="en" // أرقام إنجليزية (0-9) حتى في العربية
                required
                placeholder={t("itemForm.quantityPlaceholder")}
                step="1"
                className={styles.input}
                value={formInputData.itemQuantity}
                onChange={(e) => {
                  setFormInputData((p) => {
                    return { ...p, itemQuantity: e.target.value };
                  });
                }}
              />
            </label>
          </>
        )}
        <UnitsPerPackageField
          inputClassName={styles.input}
          value={formInputData.unitsPerPackage}
          error={errors.unitsPerPackage}
          onChange={(value) =>
            setFormInputData((p) => ({ ...p, unitsPerPackage: value }))
          }
        />
        <button
          type="submit"
          className={styles.buttonSendItemData}
          disabled={isInvalid}
        >
          {t("itemForm.add")}
        </button>
        <Link to="/admin/control-items" className="btn-global btn-primary">
          {t("itemForm.controlPanel")}
        </Link>
      </form>
    </div>
  );
}
