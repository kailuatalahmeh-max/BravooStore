// Helpers for products with variants (e.g. color × size).
// They work on Mongoose documents and on plain objects from .lean()
// (where "attributes" is a plain object, not a Map).

const OBJECT_ID_REGEX = /^[0-9a-f]{24}$/i;

const VARIANT_ERRORS = {
  INVALID_VARIANT_ID: "معرّف النوع غير صالح",
  VARIANT_REQUIRED: "يرجى اختيار نوع المنتج (مثل اللون أو المقاس)",
  NO_VARIANTS: "هذا المنتج ليس له أنواع، لا ترسل نوعاً",
  VARIANT_NOT_FOUND: "النوع المختار غير موجود أو تم حذفه",
};

const getAttribute = (attributes, name) =>
  attributes instanceof Map ? attributes.get(name) : attributes?.[name];

const findVariantById = (item, variantId) =>
  (item.variants || []).find((v) => String(v._id) === String(variantId)) ||
  null;

// "رمادي / كبير": the variant's values, in the order of the options
const variantLabel = (item, variant) =>
  (item.options || [])
    .map((o) => getAttribute(variant.attributes, o.name))
    .join(" / ");

// variantId from a request body: missing / "" / null → null
const readVariantId = (raw) => {
  if (raw === undefined || raw === null || raw === "") {
    return { variantId: null };
  }
  if (typeof raw !== "string" || !OBJECT_ID_REGEX.test(raw)) {
    return { error: "INVALID_VARIANT_ID" };
  }
  return { variantId: raw };
};

// Checks a cart or order line against the product.
// A product with variants is sold by variant only; a product without
// variants takes no variantId. Returns { variant } (null = no variants)
// or { error }.
const resolveVariant = (item, variantId) => {
  const hasVariants = (item.variants || []).length > 0;
  if (!hasVariants) {
    return variantId ? { error: "NO_VARIANTS" } : { variant: null };
  }
  if (!variantId) return { error: "VARIANT_REQUIRED" };
  const variant = findVariantById(item, variantId);
  return variant ? { variant } : { error: "VARIANT_NOT_FOUND" };
};

const variantErrorBody = (code) => ({
  success: false,
  code,
  message: VARIANT_ERRORS[code],
});

module.exports = {
  OBJECT_ID_REGEX,
  VARIANT_ERRORS,
  getAttribute,
  findVariantById,
  variantLabel,
  readVariantId,
  resolveVariant,
  variantErrorBody,
};
