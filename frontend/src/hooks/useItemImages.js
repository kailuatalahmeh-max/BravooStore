import toast from "react-hot-toast";
import { MAX_IMAGES_PER_ITEM } from "../utils/constants";
import { useTranslation } from "react-i18next";
import { cleanUrl } from "../utils/urlHelpers";

export function useItemImages(itemData, setItemData) {
  const { t } = useTranslation();

  function handleAddImageField() {
    if (itemData.images.length >= MAX_IMAGES_PER_ITEM) {
      toast.error(t("itemForm.maxImages", { count: MAX_IMAGES_PER_ITEM }));
      return;
    }
    setItemData((prev) => ({
      ...prev,
      images: [...prev.images, { imageURL: "" }],
    }));
  }

  function handleRemoveImageField(index) {
    setItemData((prev) => {
      const updatedImages = prev.images.filter((_, i) => i !== index);
      return { ...prev, images: updatedImages };
    });
  }

  function handleImageChange(index, value) {
    setItemData((prev) => {
      const updatedImages = prev.images.map((img, i) =>
        i === index ? { ...img, imageURL: cleanUrl(value) } : img,
      );
      return { ...prev, images: updatedImages };
    });
  }

  return { handleAddImageField, handleRemoveImageField, handleImageChange };
}
