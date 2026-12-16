const { ITEM_LIMITS: L } = require("./constants");
const { OBJECT_ID_REGEX } = require("./variants");

/*
  Reads "options" and "variants" from an add/edit item request.
  Checks the shape, types and limits here; the rules between them
  (every variant has a value for every option, no duplicates...) are
  checked by the Item model, which answers 400 too.

  Returns:
    { options: undefined, variants: undefined }  both not sent (edit keeps the old ones)
    { options, variants }                        cleaned values ([] + [] = no variants)
    { error }                                    a message for a 400
*/

const isPlainObject = (v) =>
  v !== null && typeof v === "object" && !Array.isArray(v);

const isHttpUrl = (url) => {
  if (url.length === 0 || url.length > L.MAX_URL_LENGTH) return false;
  try {
    return ["http:", "https:"].includes(new URL(url).protocol);
  } catch {
    return false;
  }
};

// "12", 12 → 12; null, "", true, [] → NaN (Number() would turn some into 0)
const toNumber = (v) =>
  typeof v === "number" || (typeof v === "string" && v.trim() !== "")
    ? Number(v)
    : NaN;

function parseOptions(rawOptions) {
  if (rawOptions.length > L.MAX_OPTIONS_PER_ITEM) {
    return { error: `الحد الأقصى للخيارات هو ${L.MAX_OPTIONS_PER_ITEM}` };
  }

  const options = [];
  for (const raw of rawOptions) {
    if (
      !isPlainObject(raw) ||
      typeof raw.name !== "string" ||
      !Array.isArray(raw.values)
    ) {
      return { error: "كل خيار يحتاج اسماً (name) وقائمة قيم (values)" };
    }

    const name = raw.name.trim();
    if (!name || name.length > L.MAX_OPTION_NAME_LENGTH) {
      return {
        error: `اسم الخيار يجب أن يكون من 1 إلى ${L.MAX_OPTION_NAME_LENGTH} حرفاً`,
      };
    }
    if (name.includes(".") || name.startsWith("$")) {
      return { error: "اسم الخيار لا يمكن أن يحتوي على نقطة (.) أو يبدأ بـ $" };
    }

    if (raw.values.length === 0 || raw.values.length > L.MAX_VALUES_PER_OPTION) {
      return {
        error: `كل خيار يحتاج من 1 إلى ${L.MAX_VALUES_PER_OPTION} قيمة`,
      };
    }

    const values = [];
    for (const value of raw.values) {
      const text = typeof value === "string" ? value.trim() : "";
      if (!text || text.length > L.MAX_OPTION_VALUE_LENGTH) {
        return {
          error: `قيم الخيار يجب أن تكون نصوصاً من 1 إلى ${L.MAX_OPTION_VALUE_LENGTH} حرفاً`,
        };
      }
      values.push(text);
    }

    options.push({ name, values });
  }
  return { options };
}

function parseVariant(raw, optionNames) {
  if (!isPlainObject(raw) || !isPlainObject(raw.attributes)) {
    return { error: "كل متغيّر يحتاج قيمة لكل خيار (attributes)" };
  }

  const attributes = {};
  for (const [rawKey, rawValue] of Object.entries(raw.attributes)) {
    const key = rawKey.trim();
    if (!optionNames.includes(key)) {
      return { error: `المتغيّر فيه خيار غير موجود: "${key}"` };
    }
    if (typeof rawValue !== "string") {
      return { error: "قيم المتغيّر يجب أن تكون نصوصاً" };
    }
    attributes[key] = rawValue.trim();
  }

  const price = toNumber(raw.price);
  if (!Number.isFinite(price) || price < 0 || price > L.MAX_PRICE) {
    return { error: "سعر المتغيّر غير صالح أو يتجاوز الحد المسموح" };
  }

  const quantity = raw.quantity === undefined ? 0 : toNumber(raw.quantity);
  if (!Number.isInteger(quantity) || quantity < 0 || quantity > L.MAX_QUANTITY) {
    return {
      error: `كمية المتغيّر يجب أن تكون عدداً صحيحاً بين 0 و${L.MAX_QUANTITY}`,
    };
  }

  const rawImages = raw.images === undefined ? [] : raw.images;
  if (!Array.isArray(rawImages) || rawImages.length > L.MAX_IMAGES_PER_VARIANT) {
    return {
      error: `الحد الأقصى لصور المتغيّر هو ${L.MAX_IMAGES_PER_VARIANT} صور`,
    };
  }
  const images = [];
  for (const img of rawImages) {
    const url =
      isPlainObject(img) && typeof img.imageURL === "string"
        ? img.imageURL.trim()
        : "";
    if (!isHttpUrl(url)) {
      return { error: "رابط صورة المتغيّر غير صالح أو يتجاوز الحد المسموح" };
    }
    images.push({ imageURL: url });
  }

  const variant = { attributes, price, quantity, images };

  // Keep the _id of an existing variant when editing, so carts that hold
  // it still point to the same variant
  if (raw._id !== undefined) {
    if (typeof raw._id !== "string" || !OBJECT_ID_REGEX.test(raw._id)) {
      return { error: "معرّف المتغيّر غير صالح" };
    }
    variant._id = raw._id;
  }

  return { variant };
}

function parseItemVariants(body) {
  const { options: rawOptions, variants: rawVariants } = body;

  if (rawOptions === undefined && rawVariants === undefined) {
    return { options: undefined, variants: undefined };
  }
  if (rawOptions === undefined || rawVariants === undefined) {
    return { error: "أرسل الخيارات (options) والمتغيّرات (variants) معاً" };
  }
  if (!Array.isArray(rawOptions) || !Array.isArray(rawVariants)) {
    return { error: "الخيارات والمتغيّرات يجب أن تكون قوائم" };
  }
  if (rawVariants.length > L.MAX_VARIANTS_PER_ITEM) {
    return { error: `الحد الأقصى للمتغيّرات هو ${L.MAX_VARIANTS_PER_ITEM}` };
  }

  // Checked here too (the model checks it as well), so it is the message
  // the admin sees, not "price invalid" (with no variants a price is needed)
  if (rawOptions.length > 0 && rawVariants.length === 0) {
    return { error: "المنتج الذي له خيارات يحتاج متغيّرًا واحدًا على الأقل" };
  }

  const { options, error } = parseOptions(rawOptions);
  if (error) return { error };

  const optionNames = options.map((o) => o.name);
  const variants = [];
  const ids = new Set();
  for (const raw of rawVariants) {
    const { variant, error: variantError } = parseVariant(raw, optionNames);
    if (variantError) return { error: variantError };

    if (variant._id) {
      if (ids.has(variant._id)) return { error: "معرّف المتغيّر مكرر" };
      ids.add(variant._id);
    }
    variants.push(variant);
  }

  return { options, variants };
}

module.exports = { parseItemVariants };
