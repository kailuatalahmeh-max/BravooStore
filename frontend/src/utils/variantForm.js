// The admin form's variants section: state, checks and what is sent to the API.
//
// Form state:
// {
//   enabled: boolean,                       "This product has options"
//   options: [{ name, values }],            values is the text the admin types: "رمادي، بيج"
//   rows: { [key]: { _id?, price, quantity, images, included } }
// }
// A row is one combination of values. Rows are kept by their values
// (not by position), so a row keeps its price and stock while options change.

import { validatePrice, validateQuantity } from "../validation/itemValidation.js";
import { cleanUrl } from "./urlHelpers.js";

// Same limits as ITEM_LIMITS in the backend
export const VARIANT_LIMITS = {
  MAX_OPTIONS: 3,
  MAX_VALUES: 20,
  MAX_VARIANTS: 100,
  MAX_OPTION_NAME: 30,
  MAX_OPTION_VALUE: 50,
  MAX_IMAGES: 3, // photos per variant
  MAX_URL: 500,
};

const URL_REGEX = /^https?:\/\//i;

// A row's photo links, cleaned; empty fields are skipped
export const rowImageUrls = (row) =>
  (row.images ?? []).map((img) => cleanUrl(img.imageURL)).filter(Boolean);

// The first problem with a row's photos (i18n key), or null
export function validateRowImages(row) {
  const urls = rowImageUrls(row);
  if (urls.length > VARIANT_LIMITS.MAX_IMAGES) return "rowTooManyImages";
  if (urls.some((url) => !URL_REGEX.test(url) || url.length > VARIANT_LIMITS.MAX_URL)) {
    return "rowImageUrl";
  }
  return null;
}

export const emptyVariantForm = () => ({
  enabled: false,
  options: [{ name: "", values: "" }],
  rows: {},
});

// "رمادي، بيج , رمادي" → ["رمادي", "بيج"] (English or Arabic commas, no repeats)
export function splitValues(text) {
  const values = String(text ?? "")
    .split(/[,،]/)
    .map((v) => v.trim())
    .filter(Boolean);
  return [...new Set(values)];
}

// The options as the API wants them; an option row left empty is skipped
export function cleanOptions(formOptions) {
  return formOptions
    .map((o) => ({ name: o.name.trim(), values: splitValues(o.values) }))
    .filter((o) => o.name || o.values.length);
}

// Every combination: [{ اللون: "رمادي", المقاس: "كبير" }, ...]
export function combinations(options) {
  return options.reduce(
    (combos, option) =>
      combos.flatMap((combo) =>
        option.values.map((value) => ({ ...combo, [option.name]: value })),
      ),
    [{}],
  );
}

export const comboKey = (options, attributes) =>
  options.map((o) => attributes[o.name]).join("\u0001");

export const comboLabel = (options, attributes) =>
  options.map((o) => attributes[o.name]).join(" / ");

const newRow = () => ({ price: "", quantity: "", images: [], included: true });

// The table: one row per combination, with its saved values (or a new row)
export function variantTable(form) {
  const options = cleanOptions(form.options);
  if (!options.length || options.some((o) => !o.name || !o.values.length)) {
    return [];
  }
  return combinations(options).map((attributes) => {
    const key = comboKey(options, attributes);
    return {
      key,
      attributes,
      label: comboLabel(options, attributes),
      ...(form.rows[key] ?? newRow()),
    };
  });
}

// The form for an item from the API (edit)
export function variantFormFromItem(item) {
  if (!item?.variants?.length) return emptyVariantForm();
  const options = item.options.map((o) => ({
    name: o.name,
    values: o.values.join("، "),
  }));
  const rows = {};
  for (const v of item.variants) {
    rows[comboKey(item.options, v.attributes)] = {
      _id: v._id,
      price: String(v.price),
      quantity: String(v.quantity),
      images: (v.images ?? []).map((img) => ({ imageURL: img.imageURL })),
      included: true,
    };
  }
  // A combination that exists in the options but was not made: unticked
  for (const attributes of combinations(item.options)) {
    const key = comboKey(item.options, attributes);
    if (!rows[key]) rows[key] = { ...newRow(), included: false };
  }
  return { enabled: true, options, rows };
}

// The first problem as an i18n key (variants.errors.*), or null
export function validateVariantForm(form) {
  if (!form.enabled) return null;
  const options = cleanOptions(form.options);
  const L = VARIANT_LIMITS;

  if (options.length === 0) return "noOptions";
  if (options.length > L.MAX_OPTIONS) return "tooManyOptions";
  for (const o of options) {
    if (!o.name) return "optionNameRequired";
    if (o.name.length > L.MAX_OPTION_NAME) return "optionNameTooLong";
    if (o.name.includes(".") || o.name.startsWith("$")) return "optionNameChars";
    if (o.values.length === 0) return "valuesRequired";
    if (o.values.length > L.MAX_VALUES) return "tooManyValues";
    if (o.values.some((v) => v.length > L.MAX_OPTION_VALUE)) {
      return "valueTooLong";
    }
  }
  const names = options.map((o) => o.name);
  if (new Set(names).size !== names.length) return "duplicateOption";

  const included = variantTable(form).filter((row) => row.included);
  if (included.length === 0) return "noVariants";
  if (included.length > L.MAX_VARIANTS) return "tooManyVariants";
  for (const row of included) {
    if (validatePrice(row.price)) return "rowPrice";
    if (validateQuantity(row.quantity)) return "rowQuantity";
    const imageError = validateRowImages(row);
    if (imageError) return imageError;
  }
  return null;
}

// What is sent to the API: { options, variants }
export function variantsPayload(form) {
  if (!form.enabled) return { options: [], variants: [] };
  const options = cleanOptions(form.options);
  const variants = variantTable(form)
    .filter((row) => row.included)
    .map((row) => ({
      ...(row._id && { _id: row._id }),
      attributes: row.attributes,
      price: Number(row.price),
      quantity: Number(row.quantity),
      images: rowImageUrls(row).map((imageURL) => ({ imageURL })),
    }));
  return { options, variants };
}
