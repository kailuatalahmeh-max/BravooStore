const UUID_V4_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

const COUNTRY_CODES = [
  { value: "+970", label: "Palestine" },
  { value: "+972", label: "Israel" },
];

const ITEM_LIMITS = {
  MAX_NAME_LENGTH: 100,
  MAX_DESCRIPTION_LENGTH: 500,
  MAX_URL_LENGTH: 500,
  MAX_PRICE: 1_000_000,
  MAX_QUANTITY: 100_000,
  MAX_IMAGES_PER_ITEM: 6,

  MAX_OPTIONS_PER_ITEM: 3,
  MAX_VALUES_PER_OPTION: 20,
  MAX_VARIANTS_PER_ITEM: 100,
  MAX_OPTION_NAME_LENGTH: 30,
  MAX_OPTION_VALUE_LENGTH: 50,
  MAX_IMAGES_PER_VARIANT: 3,

  MAX_UNITS_PER_PACKAGE: 100,
};

// The store's name (Store settings). Shown on the home page, the browser
// tab and the WhatsApp confirm message. Default until the admin saves one.
const STORE_NAME = {
  DEFAULT: "Bravoo Home",
  MIN_LENGTH: 2,
  MAX_LENGTH: 50,
};

// The store's currency (Store settings): only the sign shown next to prices.
// Changing it does not convert any price. Same list in the frontend
// (CURRENCIES in src/utils/constants.js, names in src/i18n currencies.*)
const CURRENCIES = [
  { value: "ILS", symbol: "₪" },
  { value: "JOD", symbol: "JD" },
  { value: "USD", symbol: "$" },
  { value: "EUR", symbol: "€" },
];
const DEFAULT_CURRENCY = "ILS";

// Contact hours (Store settings): "HH:MM", 24 hours, e.g. "09:00", "18:30"
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

const REGIONS = [
  { value: "hebron", label: "الخليل" },
  { value: "dura", label: "دورا" },
  { value: "al-fawwar", label: "الفوار" },
  { value: "bani-naim", label: "بني نعيم" },
  { value: "yatta", label: "يطا" },
  { value: "halhul", label: "حلحول" },
  { value: "beit-ummur", label: "بيت أمر" },
  { value: "al-dhaheriyeh", label: "الظاهرية" },
  { value: "as-samu", label: "السموع" },
  { value: "sa-ir", label: "سعير" },
  { value: "surif", label: "صوريف" },
  { value: "tarqumiyah", label: "ترقوميا" },
  { value: "idhna", label: "إذنا" },
  { value: "beit-kahil", label: "بيت كاحل" },
  { value: "beit-awwa", label: "بيت عوا" },
  { value: "al-arrub", label: "مخيم العروب" },
  { value: "kharas", label: "خاراس" },
  { value: "nuba", label: "نوبا" },
  { value: "ash-shuyukh", label: "الشيوخ" },
  { value: "taffuh", label: "تفوح" },
  { value: "deir-sammit", label: "دير سامت" },
];

module.exports = {
  UUID_V4_REGEX,
  COUNTRY_CODES,
  ITEM_LIMITS,
  STORE_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
  TIME_REGEX,
  REGIONS,
  ALLOWED_TYPES,
  MAX_SIZE,
};
