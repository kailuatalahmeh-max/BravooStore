// Helpers for products with variants (e.g. color × size).
// The API sends: options [{ name, values }], variants [{ _id, attributes,
// price, quantity, images }], where attributes is { [optionName]: value }.

export const hasVariants = (item) => (item?.variants?.length ?? 0) > 0;

const matches = (variant, selection) =>
  Object.entries(selection).every(
    ([name, value]) => variant.attributes?.[name] === value,
  );

// The variant with exactly these values, or null
export function findVariant(item, selection) {
  if (!hasVariants(item) || !selection) return null;
  const options = item.options ?? [];
  if (options.some((o) => selection[o.name] === undefined)) return null;
  return item.variants.find((v) => matches(v, selection)) ?? null;
}

const selectionOf = (item, variant) =>
  Object.fromEntries(
    (item.options ?? []).map((o) => [o.name, variant.attributes?.[o.name]]),
  );

// What the page shows first: the first variant in stock (else the first one)
export function initialSelection(item) {
  if (!hasVariants(item)) return null;
  const variant =
    item.variants.find((v) => v.quantity > 0) ?? item.variants[0];
  return selectionOf(item, variant);
}

// The customer picks a value. If that combination exists, take it.
// If not (e.g. beige only comes in large), move to the best variant
// with that value: in stock first, then the one closest to the current choice.
export function selectValue(item, selection, name, value) {
  const wanted = { ...selection, [name]: value };
  if (findVariant(item, wanted)) return wanted;

  const withValue = item.variants.filter((v) => v.attributes?.[name] === value);
  if (withValue.length === 0) return selection;

  const score = (v) =>
    (v.quantity > 0 ? 100 : 0) +
    Object.entries(selection).filter(([n, val]) => v.attributes?.[n] === val)
      .length;
  const best = withValue.reduce((a, b) => (score(b) > score(a) ? b : a));
  return selectionOf(item, best);
}

// How a value button looks with the current choice of the other options:
//   "available"  the combination exists and is in stock
//   "soldOut"    it exists but has no stock
//   "other"      it doesn't exist; clicking it moves to another variant
export function valueState(item, selection, name, value) {
  const variant = findVariant(item, { ...selection, [name]: value });
  if (!variant) return "other";
  return variant.quantity > 0 ? "available" : "soldOut";
}

// "رمادي / كبير"
export const variantLabel = (item, variant) =>
  (item?.options ?? []).map((o) => variant?.attributes?.[o.name]).join(" / ");

export function priceRange(item) {
  if (!hasVariants(item)) return { min: item.itemPrice, max: item.itemPrice };
  const prices = item.variants.map((v) => v.price);
  return { min: Math.min(...prices), max: Math.max(...prices) };
}

// A cart row ({ itemId: <the product>, variantId?, quantity }) → its price,
// stock and label. A variant that was removed has price 0 and stock 0.
export function cartRowInfo(row) {
  const item = row?.itemId;
  if (!item) return { price: 0, stock: 0, label: "", missing: true };
  if (!row.variantId) {
    return {
      price: item.itemPrice ?? 0,
      stock: item.itemQuantity ?? 0,
      label: "",
      missing: hasVariants(item),
    };
  }
  const variant = item.variants?.find((v) => v._id === row.variantId);
  if (!variant) return { price: 0, stock: 0, label: "", missing: true };
  return {
    price: variant.price,
    stock: variant.quantity,
    label: variantLabel(item, variant),
    missing: false,
  };
}
