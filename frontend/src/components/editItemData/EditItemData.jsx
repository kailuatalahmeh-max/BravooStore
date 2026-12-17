import toast from "react-hot-toast";
import { useTranslation } from "react-i18next";
import { useAuthStore } from "../../store/useAuthStore";
import { useAdminStore } from "../../store/useAdminStore";
import { confirmDialog } from "../../store/useConfirmStore";
import styles from "./EditItemData.module.css";
import { useContext, useState } from "react";
import { validateItem, hasErrors } from "../../validation/itemValidation";
import { ItemContext } from "../../context/ItemContext";
import ImageUploadButton from "../imageUploadButton/ImageUploadButton";
import ImagePreview from "../imagePreview/ImagePreview";
import DescriptionField from "../descriptionField/DescriptionField";
import UnitsPerPackageField from "../unitsPerPackageField/UnitsPerPackageField";
import VariantsEditor from "../variantsEditor/VariantsEditor";
import {
  validateVariantForm,
  variantFormFromItem,
  variantsPayload,
} from "../../utils/variantForm";

import { useItemImages } from "../../hooks/useItemImages";

import { cleanUrl } from "../../utils/urlHelpers";

export default function EditItemData({ onClose, item }) {
  const { t } = useTranslation();
  const { setItemsData } = useContext(ItemContext);

  const { role } = useAuthStore();
  const editItem = useAdminStore((state) => state.editItem);

  function getInitialImages(item) {
    return item.images?.length > 0
      ? item.images.map((img) => ({ imageURL: img.imageURL || "" }))
      : [{ imageURL: "" }];
  }

  function getInitialState(item) {
    return {
      images: getInitialImages(item),
      itemName: item.itemName,
      // منتج قديم بدون وصف ← ""
      itemDescription: item.itemDescription ?? "",
      itemPrice: item.itemPrice,
      itemQuantity: item.itemQuantity,
      // منتج قديم بدون الحقل ← 1
      unitsPerPackage: item.unitsPerPackage ?? 1,
    };
  }

  // بناء الحالة من العنصر القادم
  const [itemEditing, setItemEditing] = useState(() => getInitialState(item));
  const { handleAddImageField, handleRemoveImageField, handleImageChange } =
    useItemImages(itemEditing, setItemEditing);

  // Options and variants (color, size...), filled from the product
  const [variantForm, setVariantForm] = useState(() =>
    variantFormFromItem(item),
  );
  const withVariants = variantForm.enabled;
  const hadVariants = item.variants?.length > 0;

  const errors = validateItem(itemEditing, { withVariants });
  const isInvalid =
    hasErrors(errors) || validateVariantForm(variantForm) !== null;

  function handleSubmit(e) {
    e.preventDefault();
    const allowedRoles = ["admin", "moderator", "super_admin"];

    if (!allowedRoles.includes(role)) {
      toast.error(t("common.noPermission"));
      return;
    }

    // نتحقق من البيانات أولاً، ثم نسأل للتأكيد
    const cleanedImages = itemEditing.images
      .map((img) => ({ imageURL: cleanUrl(img.imageURL) }))
      .filter((img) => img.imageURL.length > 0);

    // حماية إضافية: الزر معطّل أصلاً، بس احتياطاً
    if (isInvalid) return;

    const finalItemEditing = {
      ...itemEditing,
      images: cleanedImages,
    };

    confirmDialog({
      title: t("itemForm.confirmEditTitle"),
      message: t("itemForm.confirmEditMessage", { name: item.itemName }),
      confirmText: t("itemForm.confirmEditButton"),
      variant: "success",
      onConfirm: () =>
        editItem({
          id: item._id,
          itemEditing: finalItemEditing,
          // On: the variants. Turned off: [] and [] removes them.
          // Never had any: not sent (the server keeps [])
          variantData:
            withVariants || hadVariants ? variantsPayload(variantForm) : null,
          setItemsData,
          onClose,
        }),
    });
  }

  return (
    <div
      className={styles.bodyModel}
      onClick={() => {
        onClose();
      }}
    >
      <form
        className={styles.form}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          handleSubmit(e);
        }}
      >
        <h2 className={styles.formTitle}>
          {t("itemForm.editTitle", { name: item.itemName })}
        </h2>
        <hr className={styles.hrAnderFormTitle} />

        <div className={styles.imagesSection}>
          <label className={styles.labelImageLink}>
            {t("itemForm.imageLinks")}
          </label>
          {itemEditing.images.map((img, index) => (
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
                {itemEditing.images.length > 1 && (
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
            placeholder={t("itemForm.newNamePlaceholder")}
            value={itemEditing.itemName}
            onChange={(e) => {
              setItemEditing((p) => ({ ...p, itemName: e.target.value }));
            }}
            className={styles.input}
          />
        </label>
        <DescriptionField
          inputClassName={styles.input}
          value={itemEditing.itemDescription}
          onChange={(value) =>
            setItemEditing((p) => ({ ...p, itemDescription: value }))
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
                lang="en" // أرقام إنجليزية (0-9) حتى في العربية، مثل باقي الموقع
                placeholder={t("itemForm.newPricePlaceholder")}
                value={itemEditing.itemPrice}
                onChange={(e) => {
                  setItemEditing((p) => ({ ...p, itemPrice: e.target.value }));
                }}
                className={styles.input}
              />
            </label>
            <label>
              {t("itemForm.quantity")}
              <input
                type="number"
                lang="en" // أرقام إنجليزية (0-9) حتى في العربية
                placeholder={t("itemForm.quantityPlaceholder")}
                value={itemEditing.itemQuantity}
                onChange={(e) => {
                  setItemEditing((p) => ({
                    ...p,
                    itemQuantity: e.target.value,
                  }));
                }}
                className={styles.input}
              />
            </label>
          </>
        )}
        <UnitsPerPackageField
          inputClassName={styles.input}
          value={itemEditing.unitsPerPackage}
          error={errors.unitsPerPackage}
          onChange={(value) =>
            setItemEditing((p) => ({ ...p, unitsPerPackage: value }))
          }
        />
        <div className={styles.btnsAction}>
          <button
            type="submit"
            className="btn-global btn-success"
            disabled={isInvalid}
          >
            {t("itemForm.save")}
          </button>
          <button
            type="button"
            className="btn-global btn-danger"
            onClick={() => {
              setItemEditing(getInitialState(item));
              setVariantForm(variantFormFromItem(item));
            }}
          >
            {t("itemForm.reset")}
          </button>
          <button
            type="button"
            className="btn-global btn-primary"
            onClick={() => {
              onClose();
            }}
          >
            {t("itemForm.close")}
          </button>
        </div>
      </form>
    </div>
  );
}
