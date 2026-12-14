import styles from "./ItemDetails.module.css";
import { useContext, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import toast from "react-hot-toast";
import { ItemContext } from "../../context/ItemContext";
import { useCartStore } from "../../store/useCartStore";
import CompleteOrder from "../../components/completeOrder/CompleteOrder";

import { getAllImageUrls } from "../../utils/getFirstImageUrl";
import { formatPrice } from "../../utils/formatPrice";


export default function ItemDetails() {
  const { t } = useTranslation();
  const { id } = useParams();
  const { itemsData } = useContext(ItemContext);
  const thisItem = itemsData?.find((item) => item._id === id);
  const addToCart = useCartStore((state) => state.addToCart);

  const [quantity, setQuantity] = useState(1);
  const [openCompleted, setOpenCompleted] = useState(false);
  const [selectedImage, setSelectedImage] = useState(0);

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

  const totalPrice = thisItem ? Number(quantity) * thisItem.itemPrice : 0;
  const isOutOfStock = thisItem?.itemQuantity === 0;
  const imageUrls = getAllImageUrls(thisItem);

  function handleAddToCart() {
    if (isOutOfStock || quantity <= 0 || quantity > thisItem.itemQuantity) {
      toast.error(t("item.notAvailable"));
      return;
    }

    addToCart(thisItem, quantity);
  }

  function handleBuyNow() {
    if (isOutOfStock || quantity <= 0 || quantity > thisItem.itemQuantity) {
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
          quantity={quantity}
          purchaseType={"direct"}
          items={[
            {
              id: thisItem._id,
              name: thisItem.itemName,
              image: imageUrls[0],
              price: thisItem.itemPrice,
              quantity: Number(quantity),
            },
          ]}
        ></CompleteOrder>
      )}
      <div className={`${styles.productCard} ${styles.imageRight}`}>
        {" "}
        <div className={styles.imageSection}>
          <img
            src={imageUrls[selectedImage]}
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
                    index === selectedImage ? styles.activeThumb : ""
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
          <div className={styles.priceSection}>
            <p className={styles.priceWord}>{t("item.price")}</p>
            <span className={styles.lastPrice}>{formatPrice(thisItem.itemPrice)}</span>

            <p className={styles.priceWord}>{t("item.totalPrice")}</p>
            <span className={styles.lastPrice}>{formatPrice(totalPrice)}</span>
          </div>

          <p className={styles.p_availableQuantity}>
            {t("item.availableQuantity")}{" "}
            <span
              className={styles.span_availableQuantity}
              style={{
                backgroundColor:
                  thisItem.itemQuantity <= 5 ? "#fee2e2" : "#f3f4f6",
                color: thisItem.itemQuantity <= 5 ? "#dc2626" : "#1f2937",
                borderColor: thisItem.itemQuantity <= 5 ? "#fca5a5" : "#e5e7eb",
              }}
            >
              {thisItem.itemQuantity}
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
                {t("item.maxQuantity", { count: thisItem.itemQuantity })}
              </span>
              <input
                type="number"
                lang="en" // أرقام إنجليزية (0-9) حتى في العربية
                min="1"
                max={thisItem.itemQuantity}
                required
                value={quantity}
                onChange={(e) => {
                  const val = Math.max(
                    1,
                    Math.min(
                      Number(e.target.value),
                      thisItem?.itemQuantity || 1,
                    ),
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
