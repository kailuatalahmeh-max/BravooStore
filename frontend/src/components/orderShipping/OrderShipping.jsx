import { useTranslation } from "react-i18next";
import { formatPrice, orderCurrency } from "../../utils/formatPrice";

// "Shipping (2 packages): 40.00 ₪" for a saved order.
// Orders made before shipping was added have no shippingFee: nothing is shown.
export default function OrderShipping({ order, className }) {
  const { t } = useTranslation();
  if (typeof order?.shippingFee !== "number") return null;

  const packages = t("checkout.packagesCount", { count: order.packages ?? 0 });
  return (
    <span className={className}>
      {t("checkout.shipping")} ({packages}):{" "}
      {order.shippingFee === 0
        ? t("checkout.freeShipping")
        : formatPrice(order.shippingFee, orderCurrency(order))}
    </span>
  );
}
