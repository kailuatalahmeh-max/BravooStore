import styles from "./ItemList.module.css";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import { getFirstImageUrl } from "../../utils/getFirstImageUrl";
import { formatPrice } from "../../utils/formatPrice";
import { priceRange } from "../../utils/variants";

export default function ItemList({
  _id,
  imageURL,
  images,
  itemName,
  itemPrice,
  itemQuantity,
  variants,
}) {
  const { t } = useTranslation();
  const isOutOfStock = itemQuantity === 0;
  // Variants with different prices: "From <the lowest>"
  const { min, max } = priceRange({ itemPrice, variants });

  return (
    <Link to={`/itemDetails/${_id}`} className={styles.itemCard}>
      <img src={getFirstImageUrl({ imageURL, images })} alt={itemName} />{" "}
      <span className={styles.itemName}>{itemName}</span>
      <span className={styles.itemPrice}>
        {min < max
          ? t("item.fromPrice", { price: formatPrice(min) })
          : formatPrice(min)}
      </span>
      <span
        className={styles.stockBadge}
        style={{
          color: isOutOfStock
            ? "#dc2626"
            : itemQuantity <= 5
              ? "#dc2626"
              : "#16a34a",
        }}
      >
        {isOutOfStock
          ? t("stock.out")
          : itemQuantity <= 5
            ? t("stock.few", { count: itemQuantity })
            : t("stock.in")}
      </span>
    </Link>
  );
}
