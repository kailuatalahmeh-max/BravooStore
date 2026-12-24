import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import styles from "./Policies.module.css";
import { POLICIES } from "./policiesContent";
import { usePublicSettingsStore } from "../../store/usePublicSettingsStore";
import { useStoreName } from "../../hooks/useStoreName";
import { formatPrice } from "../../utils/formatPrice";
import { CURRENCIES } from "../../utils/constants";
import { policyItemText, policyParts } from "../../utils/policies";
import { useSeo } from "../../hooks/useSeo";

/*
  /policies: the store policies (text in policiesContent.js), in the site
  language. The {{...}} values come from Store settings, so the page always
  shows the current name, contact hours, WhatsApp number, currency and fee.
*/
export default function Policies() {
  const { t, i18n } = useTranslation();
  const storeName = useStoreName();
  const load = usePublicSettingsStore((state) => state.load);
  const contactHours = usePublicSettingsStore((state) => state.contactHours);
  const whatsappNumber = usePublicSettingsStore((state) => state.whatsappNumber);
  const currency = usePublicSettingsStore((state) => state.currency);
  const fee = usePublicSettingsStore((state) => state.shippingFeePerPackage);
  const status = usePublicSettingsStore((state) => state.status);

  useEffect(() => {
    load();
  }, [load]);

  const content = i18n.language?.startsWith("en") ? POLICIES.en : POLICIES.ar;
  const symbol = CURRENCIES.find((c) => c.value === currency)?.symbol || "";
  const values = {
    storeName,
    from: contactHours?.from,
    to: contactHours?.to,
    whatsapp: whatsappNumber,
    currency: `${t(`currencies.${currency}`)} (${symbol})`,
    shippingFee: fee == null ? "—" : formatPrice(fee),
    shippingFeeNumber: fee,
  };

  useSeo({
    title: policyParts(content.title, values)
      .map((part) => part.value ?? part.text)
      .join(""),
    description: t("seo.policiesDescription", { name: storeName }),
    path: "/policies",
  });

  // The text with its values; times and the phone number read left-to-right
  const render = (text) =>
    policyParts(text, values).map((part, i) =>
      part.value == null ? (
        part.text
      ) : (
        <bdi key={i} dir={part.ltr ? "ltr" : undefined} className={styles.value}>
          {part.value}
        </bdi>
      ),
    );

  // The text needs the store settings (fee, hours, WhatsApp, currency). Until
  // they load (the server may be waking up), show a loading line, not a wrong
  // value (e.g. "delivery is free" before the fee is known).
  const ready = status === "loaded";

  return (
    <div className={styles.page}>
      <article className={styles.policies}>
        <header className={styles.header}>
          <h1 className={styles.title}>{render(content.title)}</h1>
          <p className={styles.updated}>{content.updated}</p>
        </header>

        {!ready && (
          <div className={styles.state} role="status">
            {status === "error" ? (
              <>
                <p>{t("policies.error")}</p>
                <button type="button" className={styles.retry} onClick={load}>
                  {t("policies.retry")}
                </button>
              </>
            ) : (
              <p>{t("policies.loading")}</p>
            )}
          </div>
        )}

        {ready && content.sections.map((section) => (
          <section key={section.title} className={styles.section}>
            <h2 className={styles.sectionTitle}>{section.title}</h2>
            <ul className={styles.list}>
              {section.items.map((item, i) => {
                const text = policyItemText(item, values);
                return text ? <li key={i}>{render(text)}</li> : null;
              })}
            </ul>
          </section>
        ))}
      </article>
    </div>
  );
}
