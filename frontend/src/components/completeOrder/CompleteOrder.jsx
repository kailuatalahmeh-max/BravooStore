import { useContext, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import styles from "./CompleteOrder.module.css";
import { useOrderStore } from "../../store/useOrderStore";
import { ItemContext } from "../../context/ItemContext";
import { COUNTRY_CODES } from "../../utils/constants";
import { deliveryCities } from "../../utils/governorates";
import { usePublicSettingsStore } from "../../store/usePublicSettingsStore";
import { formatPrice } from "../../utils/formatPrice";
import WhatsAppConfirm from "../whatsAppConfirm/WhatsAppConfirm";
import { saveOrder } from "../../utils/savedOrders";
import { orderTotals } from "../../utils/shipping";
import { useShippingFee } from "../../hooks/useShippingFee";

// items: [{ id, itemId, name, image, price, quantity, unitsPerPackage }]
// ← ملخص الطلب فوق الفورم
// (id يجب أن يكون مختلفاً لكل سطر: نوعان من نفس المنتج = سطران؛
// itemId نفسه للنوعين، لأن الطرود تُحسب لكل منتج)
export default function CompleteOrder({
  onClose,
  itemId,
  variantId,
  quantity,
  purchaseType,
  items = [],
}) {
  const { t } = useTranslation();
  const shippingFee = useShippingFee();
  const totals = orderTotals(items, shippingFee);
  const piecesCount = items.reduce((sum, i) => sum + i.quantity, 0);
  const setDirectPurchaseData = useOrderStore(
    (state) => state.setDirectPurchaseData,
  );
  const setCartPurchaseData = useOrderStore(
    (state) => state.setCartPurchaseData,
  );

  const { setItemsData } = useContext(ItemContext);
  // Where the store delivers (Store settings): the customer picks a
  // governorate, then a city, only from this area
  const deliveryArea = usePublicSettingsStore((state) => state.deliveryArea);

  const [submitting, setSubmitting] = useState(false);
  // يمنع الضغط المزدوج السريع: الـ state يتحدث بعد إعادة الرسم، أما الـ ref فوراً
  const submittingRef = useRef(false);
  // بعد نجاح الشراء: { orderId, confirmCode, expiresAt, whatsappUrl }
  const [confirmation, setConfirmation] = useState(null);
  const [formData, setFormData] = useState({
    fullName: "",
    countryCode: "+970",
    phoneNumber: "",
    governorate: "",
    city: "",
  });
  // Only one governorate in the area: it is chosen already
  const governorate =
    formData.governorate ||
    (deliveryArea.length === 1 ? deliveryArea[0].governorate : "");
  const purchaseDetails = { ...formData, governorate };

  async function handleSubmit(e) {
    e.preventDefault();
    if (submittingRef.current) return;
    submittingRef.current = true;
    try {
      setSubmitting(true);
      let result = null;
      if (purchaseType === "direct") {
        result = await setDirectPurchaseData({
          purchaseDetails,
          itemId: itemId,
          variantId: variantId,
          quantity: quantity,
          setItemsData: setItemsData,
        });
      } else if (purchaseType === "cart") {
        result = await setCartPurchaseData({ purchaseDetails });
      }

      // نجح الشراء ← ننتقل لخطوة تأكيد واتساب (الفشل: الفورم يبقى مفتوح)
      if (result?.orderId && result?.confirmCode) {
        // نحفظ الطلب في هذا المتصفح، فيظهر في "طلباتي" بدون كتابة أي شيء
        saveOrder({
          code: result.confirmCode,
          phoneNumber: `${formData.countryCode}${formData.phoneNumber.trim()}`,
        });
        setConfirmation(result);
      } else if (result) {
        onClose();
      }
    } catch {
      // تم التعامل مع الخطأ في المخزن
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  }

  // أثناء الإرسال لا نغلق النافذة، حتى لا يضيع رمز التأكيد إذا نجح الطلب
  function closeForm() {
    if (submittingRef.current) return;
    onClose();
  }

  // خطوة تأكيد واتساب: الضغط خارج النافذة لا يغلقها، حتى لا يضيع الرمز بالغلط
  if (confirmation) {
    return (
      <div className={styles.bodyPage}>
        <div className={styles.formPage}>
          <button
            type="button"
            className={styles.closeModal}
            aria-label={t("common.close")}
            onClick={onClose}
          >
            ❌
          </button>
          <WhatsAppConfirm confirmation={confirmation} onClose={onClose} />
        </div>
      </div>
    );
  }

  return (
    <div
      className={styles.bodyPage}
      onClick={closeForm}
    >
      <form
        className={styles.formPage}
        onClick={(e) => e.stopPropagation()}
        onSubmit={(e) => {
          handleSubmit(e);
        }}
      >
        <button
          type="button"
          className={styles.closeModal}
          aria-label={t("common.close")}
          disabled={submitting}
          onClick={closeForm}
        >
          ❌
        </button>
        <h2 className={styles.titleForm}>{t("checkout.title")}</h2>
        <hr className={styles.hr} />

        {items.length > 0 && (
          <section className={styles.orderInfo}>
            <div className={styles.orderInfoHeader}>
              <h3 className={styles.orderInfoTitle}>
                {t("checkout.orderSummary")}
              </h3>
              <span className={styles.piecesCount}>
                {t("checkout.piecesCount", { count: piecesCount })}
              </span>
            </div>
            <ul className={styles.orderItems}>
              {items.map((item) => (
                <li key={item.id} className={styles.orderItem}>
                  <img
                    className={styles.orderItemImage}
                    src={item.image}
                    alt={item.name}
                  />
                  <div className={styles.orderItemText}>
                    <p className={styles.orderItemName}>{item.name}</p>
                    <p className={styles.orderItemQty}>
                      {t("checkout.qtyTimesPrice", {
                        quantity: item.quantity,
                        price: formatPrice(item.price),
                      })}
                    </p>
                  </div>
                  <strong className={styles.orderItemTotal}>
                    {formatPrice(item.price * item.quantity)}
                  </strong>
                </li>
              ))}
            </ul>
            <dl className={styles.costLines}>
              <div className={styles.costLine}>
                <dt>{t("checkout.itemsTotal")}</dt>
                <dd>{formatPrice(totals.itemsTotal)}</dd>
              </div>
              <div className={styles.costLine}>
                <dt>
                  {t("checkout.shipping")}{" "}
                  <span className={styles.packagesNote}>
                    ({t("checkout.packagesCount", { count: totals.packages })})
                  </span>
                </dt>
                <dd>
                  {totals.shippingFee === null
                    ? "—"
                    : totals.shippingFee === 0
                      ? t("checkout.freeShipping")
                      : formatPrice(totals.shippingFee)}
                </dd>
              </div>
            </dl>
            <div className={styles.summaryBox}>
              <span>{t("checkout.totalPrice")} </span>
              <strong>{formatPrice(totals.totalPrice)}</strong>
            </div>
          </section>
        )}

        <label className={styles.label}>
          {t("checkout.fullName")}
          <input
            className={styles.input}
            type="text"
            required
            placeholder={t("checkout.fullNamePlaceholder")}
            value={formData.fullName}
            onChange={(e) => {
              setFormData((p) => ({ ...p, fullName: e.target.value }));
            }}
          />
        </label>

        <label className={styles.label}>
          {t("checkout.phone")}
          <div className={styles.phoneContainer}>
            <select
              name="countryCode"
              className={styles.selectSection}
              value={formData.countryCode}
              onChange={(e) =>
                setFormData((p) => ({ ...p, countryCode: e.target.value }))
              }
            >
              {COUNTRY_CODES.map((CC) => (
                <option
                  key={CC.value}
                  value={CC.value}
                  className={styles.optionsSection}
                >
                  {t(CC.labelKey)}
                </option>
              ))}
            </select>
            <input
              className={styles.inputPhone}
              type="tel"
              required
              placeholder={t("checkout.phonePlaceholder")}
              value={formData.phoneNumber}
              onChange={(e) => {
                setFormData((p) => ({ ...p, phoneNumber: e.target.value }));
              }}
            />
          </div>
        </label>
        <label className={styles.label}>
          {t("checkout.governorate")}
          <select
            className={styles.input}
            required
            value={governorate}
            onChange={(e) =>
              // a new governorate: the city is chosen again
              setFormData((p) => ({ ...p, governorate: e.target.value, city: "" }))
            }
          >
            <option value="" disabled>
              {t("checkout.selectGovernorate")}
            </option>
            {deliveryArea.map((zone) => (
              <option
                key={zone.governorate}
                value={zone.governorate}
                className={styles.selectRegion}
              >
                {t(`governorates.${zone.governorate}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.label}>
          {t("checkout.city")}
          <select
            className={styles.input}
            required
            disabled={!governorate}
            value={formData.city}
            onChange={(e) =>
              setFormData((p) => ({ ...p, city: e.target.value }))
            }
          >
            <option value="" disabled>
              {t("checkout.selectCity")}
            </option>
            {deliveryCities(deliveryArea, governorate).map((city) => (
              <option key={city} value={city} className={styles.selectRegion}>
                {t(`cities.${city}`)}
              </option>
            ))}
          </select>
        </label>

        <hr className={styles.hr} />
        <button
          type="submit"
          className={`${styles.btnSubmit} ${submitting ? styles.isSubmitting : ""}`}
          aria-busy={submitting}
          disabled={
            !formData.fullName.trim() ||
            !formData.phoneNumber.trim() ||
            !governorate ||
            !formData.city ||
            submitting
          }
        >
          {submitting ? (
            <>
              <span className={styles.spinner} aria-hidden="true" />
              {t("checkout.submitting")}
            </>
          ) : (
            t("checkout.submit")
          )}
        </button>
        {/* new tab: the form stays filled */}
        <p className={styles.policiesNote}>
          {t("checkout.agreePolicies")}{" "}
          <a href="/policies" target="_blank" rel="noopener noreferrer">
            {t("policies.link")}
          </a>
        </p>
      </form>
    </div>
  );
}
