import styles from "./ItemDetails.module.css";
import { useContext, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ItemContext } from "../../context/ItemContext";
import { useCartStore } from "../../store/useCartStore";
import CompleteOrder from "../../components/completeOrder/CompleteOrder";
import VariantPicker from "../../components/variantPicker/VariantPicker";
import { useRecordItemView } from "../../hooks/useRecordItemView";
import { useSeo } from "../../hooks/useSeo";
import { useStoreName } from "../../hooks/useStoreName";
import { usePublicSettingsStore } from "../../store/usePublicSettingsStore";
import { clipText, productJsonLd } from "../../utils/seo";

import { getAllImageUrls } from "../../utils/getFirstImageUrl";
import { formatPrice } from "../../utils/formatPrice";
import {
  findVariant,
  hasVariants,
  initialSelection,
  variantLabel,
} from "../../utils/variants";


export default function ItemDetails() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { itemsData, itemsLoading } = useContext(ItemContext);
  const thisItem = itemsData?.find((item) => item._id === id);
  const storeName = useStoreName();
  const currency = usePublicSettingsStore((state) => state.currency);
  const addToCart = useCartStore((state) => state.addToCart);

  const [quantity, setQuantity] = useState(1);
  const [openCompleted, setOpenCompleted] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);
  // { [optionName]: value } for a product with variants (null = the default)
  const [selection, setSelection] = useState(null);

  // Count the page view (private stat), once the product is known to exist
  useRecordItemView(id, Boolean(thisItem));

  // SEO: the product's name, description and data (price, stock) for search
  // engines. A product that doesn't exist (after loading) is "noindex".
  const path = `/itemDetails/${id}`;
  useSeo(
    thisItem
      ? {
          title: `${thisItem.itemName} | ${storeName}`,
          description:
            clipText(thisItem.itemDescription) ||
            t("seo.productDescription", { item: thisItem.itemName, name: storeName }),
          path,
          jsonLd: productJsonLd(thisItem, {
            url: `${window.location.origin}${path}`,
            currency,
            images: (thisItem.images || [])
              .map((img) => img.imageURL)
              .filter((url) => /^https?:\/\//.test(url)),
          }),
        }
      : { title: storeName, noindex: !itemsLoading },
  );

  if (!itemsData) {
    return (
      <div className={styles.bodyPage}>
        <p>{t("item.loading")}</p>
      </div>
    );
  }

  if (!thisItem) {
    return (
      <div className={styles.bodyPage}>
        <p>{t("item.notFound")}</p>
      </div>
    );
  }

  // A product with variants: the chosen variant gives the price, the stock
  // and its own images (shown first). A choice left from another product
  // (the page stays mounted when the link changes) falls back to the default.
  const withVariants = hasVariants(thisItem);
  const currentSelection =
    withVariants && findVariant(thisItem, selection)
      ? selection
      : initialSelection(thisItem);
  const variant = withVariants
    ? findVariant(thisItem, currentSelection)
    : null;
  const unitPrice = variant ? variant.price : thisItem.itemPrice;
  const stock = withVariants ? (variant?.quantity ?? 0) : thisItem.itemQuantity;
  const label = variant ? variantLabel(thisItem, variant) : "";

  // A smaller stock after changing the variant lowers the quantity too
  const orderQuantity = Math.min(Number(quantity), Math.max(stock, 1));
  const totalPrice = orderQuantity * unitPrice;
  const isOutOfStock = stock === 0;
  const imageUrls = [
    ...new Set([
      ...(variant?.images ?? []).map((img) => img.imageURL),
      ...getAllImageUrls(thisItem),
    ]),
  ];
  const shownImage = imageUrls[selectedImage] ?? imageUrls[0];

  function handleSelect(newSelection) {
    setSelection(newSelection);
    setSelectedImage(0);
  }

  function handleAddToCart() {
    if (isOutOfStock || orderQuantity <= 0 || orderQuantity > stock) {
      toast.error(t("item.notAvailable"));
      return;
    }

    addToCart(thisItem, orderQuantity, variant?._id);
  }

  function handleBuyNow() {
    if (isOutOfStock || orderQuantity <= 0 || orderQuantity > stock) {
      toast.error(t("item.notAvailable"));
      return;
    }
    setOpenCompleted(true);
  }

  function onClose() {
    setOpenCompleted(false);
  }

  return (
    <div className={styles.bodyPage}>
      {openCompleted && (
        <CompleteOrder
          onClose={onClose}
          itemId={thisItem._id}
          variantId={variant?._id}
          quantity={orderQuantity}
          purchaseType={"direct"}
          items={[
            {
              id: thisItem._id,
              itemId: thisItem._id,
              unitsPerPackage: thisItem.unitsPerPackage,
              name: label ? `${thisItem.itemName} — ${label}` : thisItem.itemName,
              image: imageUrls[0],
              price: unitPrice,
              quantity: orderQuantity,
            },
          ]}
        ></CompleteOrder>
      )}
      <div className={`${styles.productCard} ${styles.imageRight}`}>
        {" "}
        <div className={styles.imageSection}>
          <img
            src={shownImage}
            alt={thisItem.itemName}
            className={styles.imgItem}
          />
          {imageUrls.length > 1 && (
            <div className={styles.thumbnailContainer}>
              {imageUrls.map((url, index) => (
                <img
                  key={url}
                  src={url}
                  alt={`${thisItem.itemName} - ${index + 1}`}
                  className={`${styles.thumbnail} ${
                    url === shownImage ? styles.activeThumb : ""
                  }`}
                  onClick={() => setSelectedImage(index)}
                />
              ))}
            </div>
          )}
        </div>
        <div className={styles.itemDetails}>
          <h2 className={styles.itemName}>{thisItem.itemName}</h2>
          {/* نص عادي فقط (React يحمي من HTML)، والأسطر الجديدة تظهر كما كتبها الأدمن */}
          {thisItem.itemDescription?.trim() && (
            <p className={styles.itemDescription}>{thisItem.itemDescription}</p>
          )}
          {withVariants && (
            <VariantPicker
              item={thisItem}
              selection={currentSelection}
              onChange={handleSelect}
            />
          )}
          <div className={styles.priceSection}>
            <p className={styles.priceWord}>{t("item.price")}</p>
            <span className={styles.lastPrice}>{formatPrice(unitPrice)}</span>

            <p className={styles.priceWord}>{t("item.totalPrice")}</p>
            <span className={styles.lastPrice}>{formatPrice(totalPrice)}</span>
          </div>

          <p className={styles.p_availableQuantity}>
            {t("item.availableQuantity")}{" "}
            <span
              className={styles.span_availableQuantity}
              style={{
                backgroundColor: stock <= 5 ? "#fee2e2" : "#f3f4f6",
                color: stock <= 5 ? "#dc2626" : "#1f2937",
                borderColor: stock <= 5 ? "#fca5a5" : "#e5e7eb",
              }}
            >
              {stock}
            </span>
          </p>

          <form
            onSubmit={(e) => {
              e.preventDefault();
            }}
            className={styles.quantityForm}
          >
            <label>
              {t("item.selectQuantity")}{" "}
              <span className={styles.maximumQuantity}>
                {t("item.maxQuantity", { count: stock })}
              </span>
              <input
                type="number"
                lang="en" // أرقام إنجليزية (0-9) حتى في العربية
                min="1"
                max={stock}
                required
                value={orderQuantity}
                onChange={(e) => {
                  const val = Math.max(
                    1,
                    Math.min(Number(e.target.value), stock || 1),
                  );
                  setQuantity(val);
                }}
              />
            </label>
            <div className={styles.actionsContainer}>
              <button
                disabled={isOutOfStock}
                type="button"
                className="btn-success btn-global"
                onClick={() => {
                  handleBuyNow();
                }}
              >
                {isOutOfStock ? t("item.outOfStock") : t("item.buyNow")}
              </button>
              <button
                disabled={isOutOfStock}
                type="button"
                onClick={() => {
                  handleAddToCart();
                }}
                className={`${styles.btnSecondary} btn-global`}
              >
                {t("item.addToCart")}
              </button>
            </div>
          </form>
          <h5 className={styles.codTitle}>{t("item.codTitle")}</h5>
          <p className={styles.desc}>{t("item.codDesc")}</p>
        </div>
      </div>
    </div>
  );
}
