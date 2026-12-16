import { PLACEHOLDER_IMAGE } from "./constants";

export function getFirstImageUrl(item) {
  if (item?.images && item.images.length > 0) {
    return item.images[0].imageURL;
  }

  return PLACEHOLDER_IMAGE;
}

export function getAllImageUrls(item) {
  if (item?.images && item.images.length > 0) {
    return item.images.map((img) => img.imageURL);
  }

  return [PLACEHOLDER_IMAGE];
}

// The cart row's picture: the variant's first image, else the product's
export function cartRowImage(row) {
  const item = row?.itemId;
  const variant = row?.variantId
    ? item?.variants?.find((v) => v._id === row.variantId)
    : null;
  return variant?.images?.[0]?.imageURL ?? getFirstImageUrl(item);
}
