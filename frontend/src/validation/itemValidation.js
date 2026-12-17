import { ITEM_LIMITS, MAX_IMAGES_PER_ITEM } from "../utils/constants.js";

const PRICE_REGEX = /^\d+(\.\d{1,2})?$/; // رقم موجب، لحد خانتين عشريتين
const QUANTITY_REGEX = /^\d+$/; // عدد صحيح بس
const URL_REGEX = /^https?:\/\//i; // يبدأ بـ http أو https (يرفض blob: و javascript:)

// يحوّل أي قيمة لنص نظيف
// (مهم للتعديل: السعر والكمية يجوا من الداتابيز كـ Number)
const toText = (value) => String(value ?? "").trim();

function validateName(value) {
  const name = toText(value);
  if (!name) return "required";
  if (name.length < ITEM_LIMITS.NAME_MIN) return "nameTooShort";
  if (name.length > ITEM_LIMITS.NAME_MAX) return "nameTooLong";
  return null;
}

// الوصف اختياري: فارغ = مسموح
function validateDescription(value) {
  if (toText(value).length > ITEM_LIMITS.DESCRIPTION_MAX) return "descriptionTooLong";
  return null;
}

function validateNumber(value, regex, max) {
  const str = toText(value);
  if (!str) return "required";
  if (!regex.test(str)) return "invalidNumber";
  // 0 مسموح (مثل الـ backend): كمية 0 = نفذت الكمية، وسعر 0 = مجاني
  // الرقم السالب مرفوض أصلاً من الـ regex
  const num = Number(str);
  if (num > max) return "tooLarge";
  return null;
}

export const validatePrice = (value) =>
  validateNumber(value, PRICE_REGEX, ITEM_LIMITS.MAX_PRICE);
export const validateQuantity = (value) =>
  validateNumber(value, QUANTITY_REGEX, ITEM_LIMITS.MAX_QUANTITY);

// كم قطعة بالطرد الواحد (للشحن): عدد صحيح من 1 لـ 100
export function validateUnitsPerPackage(value) {
  const str = toText(value);
  if (!str) return "required";
  if (!QUANTITY_REGEX.test(str)) return "invalidNumber";
  const num = Number(str);
  if (num < 1) return "invalidNumber";
  if (num > ITEM_LIMITS.MAX_UNITS_PER_PACKAGE) return "tooLarge";
  return null;
}

function validateImages(images = []) {
  const urls = images.map((img) => toText(img.imageURL)).filter(Boolean);
  if (urls.length === 0) return "atLeastOneImage";
  if (urls.length > MAX_IMAGES_PER_ITEM) return "tooManyImages";
  if (urls.some((url) => !URL_REGEX.test(url))) return "invalidImageUrl";
  return null;
}

// ترجع object فيه الحقول الغلط بس. مثال: { itemName: "nameTooShort" }
// withVariants: السعر والكمية من الأنواع، فلا نفحص حقلي المنتج
export function validateItem(values, { withVariants = false } = {}) {
  const errors = {
    itemName: validateName(values.itemName),
    itemDescription: validateDescription(values.itemDescription),
    itemPrice: withVariants ? null : validatePrice(values.itemPrice),
    itemQuantity: withVariants ? null : validateQuantity(values.itemQuantity),
    images: validateImages(values.images),
    unitsPerPackage: validateUnitsPerPackage(values.unitsPerPackage),
  };
  return Object.fromEntries(Object.entries(errors).filter(([, error]) => error));
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0;
}