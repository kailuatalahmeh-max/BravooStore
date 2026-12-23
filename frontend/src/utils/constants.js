// صورة بديلة للمنتج بدون صور. ملف داخل المشروع (public/)، لا يعتمد على موقع خارجي
export const PLACEHOLDER_IMAGE = "/placeholder-image.svg";
export const MAX_IMAGES_PER_ITEM = 6;
export const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const MAX_SIZE = 5 * 1024 * 1024; // 5MB

// نفس القائمة في صفحة الشراء وصفحة "طلباتي" (ويجب أن تطابق COUNTRY_CODES في الـ backend)
// labelKey = مفتاح الترجمة في src/i18n (countries.*)
export const COUNTRY_CODES = [
  { value: "+970", labelKey: "countries.palestine" },
  { value: "+972", labelKey: "countries.israel" },
];



// تغيير حالة الطلب المسموح (يجب أن يطابق TRANSITIONS في الـ backend: updateOrderStatus)
export const ORDER_TRANSITIONS = {
  Pending: ["Accepted", "Cancelled"],
  Accepted: ["Delivered", "Cancelled"],
  Delivered: ["Accepted"],
  Cancelled: ["Pending", "Accepted"],
};

export const ITEM_LIMITS = {
  NAME_MIN: 2,
  NAME_MAX: 100,
  DESCRIPTION_MAX: 500, // نفس الحد في الـ backend

  MAX_NAME_LENGTH: 100,
  MAX_URL_LENGTH: 500,
  MAX_PRICE: 1_000_000,
  MAX_QUANTITY: 100_000,
  MAX_IMAGES_PER_ITEM: 6,
  MAX_UNITS_PER_PACKAGE: 100, // نفس الحد في الـ backend
};

// عملة المتجر: نفس CURRENCIES في الـ backend؛ الأسماء في src/i18n (currencies.*)
// فقط الرمز بجانب الأسعار يتغير، الأسعار لا تُحوَّل
export const CURRENCIES = [
  { value: "ILS", symbol: "₪", labelKey: "currencies.ILS" },
  { value: "JOD", symbol: "JD", labelKey: "currencies.JOD" },
  { value: "USD", symbol: "$", labelKey: "currencies.USD" },
  { value: "EUR", symbol: "€", labelKey: "currencies.EUR" },
];
export const DEFAULT_CURRENCY = "ILS";

// نفس قيم REGIONS في الـ backend؛ الأسماء في src/i18n (regions.*)
export const REGIONS = [
  "hebron",
  "dura",
  "al-fawwar",
  "bani-naim",
  "yatta",
  "halhul",
  "beit-ummur",
  "al-dhaheriyeh",
  "as-samu",
  "sa-ir",
  "surif",
  "tarqumiyah",
  "idhna",
  "beit-kahil",
  "beit-awwa",
  "al-arrub",
  "kharas",
  "nuba",
  "ash-shuyukh",
  "taffuh",
  "deir-sammit",
];
