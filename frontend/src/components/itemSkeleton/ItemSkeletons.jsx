import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./ItemSkeletons.module.css";

const CARDS = 8;
const SLOW_AFTER_MS = 5000;

// Grey cards in the shape of the product cards, shown on the first load.
// Rendered inside the products grid (.itemLinks), so they take the same places.
export default function ItemSkeletons() {
  const { t } = useTranslation();
  // Each load mounts this again, so the 5 seconds start over
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    <>
      {/* Screen readers hear "Loading products", then the slow message */}
      <p
        role="status"
        className={slow ? styles.slowMessage : styles.srOnly}
      >
        {slow ? t("home.slowLoading") : t("home.loadingItems")}
      </p>

      {Array.from({ length: CARDS }, (_, i) => (
        <div key={i} className={styles.card} aria-hidden="true">
          <span className={`${styles.block} ${styles.badge}`} />
          <span className={`${styles.block} ${styles.image}`} />
          <span className={`${styles.block} ${styles.name}`} />
          <span className={`${styles.block} ${styles.price}`} />
        </div>
      ))}
    </>
  );
}
