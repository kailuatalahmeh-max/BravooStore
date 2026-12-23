import styles from "./Cart.module.css";
import { useTranslation } from "react-i18next";
import { formatPrice } from "../../utils/formatPrice";
import { cartRowInfo } from "../../utils/variants";
import { cartRowImage } from "../../utils/getFirstImageUrl";

export default function CartItem({ item, onReduce, onAdd, onDelete }) {
  const { t } = useTranslation();
  // A row with a variant: its price, its label (e.g. "رمادي / كبير") and image
  const { price, label, missing } = cartRowInfo(item);

  return (
    <main className={styles.mainCart}>
      <div className={styles.itemDetails}>
        <img
          className={styles.itemImage}
          src={cartRowImage(item)}
          alt={t("cart.imageAlt")}
        />
        <div className={styles.itemNameAndPrice}>
          <p className={styles.itemName}>{item.itemId?.itemName}</p>
          {label && <p className={styles.itemVariant}>{label}</p>}
          {missing ? (
            <p className={styles.itemMissing}>{t("cart.variantMissing")}</p>
          ) : (
            <p className={styles.itemPrice}>
              {t("cart.itemPrice", { price: formatPrice(price) })}
            </p>
          )}
        </div>
      </div>
      <div className={styles.itemManagement}>
        <div className={styles.quantitySelector}>
          <button type="button" className={styles.globalBtn} onClick={onReduce}>
            -
          </button>
          <p className={styles.quantity}>{item.quantity} </p>
          <button type="button" className={styles.globalBtn} onClick={onAdd}>
            +
          </button>
        </div>
        <button
          type="button"
          className={styles.drobFromCart}
          onClick={onDelete}
        >
          🗑️
        </button>
      </div>
    </main>
  );
}
