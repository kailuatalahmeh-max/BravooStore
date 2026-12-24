// SEO helpers (page descriptions, product data for search engines).
// No imports: the tests load this file directly.

// One line of plain text, at most `max` characters, cut at a word: for
// <meta name="description"> ("" for no text)
export function clipText(text, max = 160) {
  const line = String(text ?? "").replace(/\s+/g, " ").trim();
  if (line.length <= max) return line;
  const cut = line.slice(0, max - 1);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > max * 0.6 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

const IN_STOCK = "https://schema.org/InStock";
const OUT_OF_STOCK = "https://schema.org/OutOfStock";

// A product page as schema.org Product data (JSON-LD), so search engines can
// show its name, price, currency and stock.
// item: the product; url: the page address; currency: "ILS"...;
// images: the photo addresses (absolute)
export function productJsonLd(item, { url, currency, images = [] }) {
  const prices = item.variants?.length
    ? item.variants.map((v) => Number(v.price))
    : [Number(item.itemPrice)];
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const availability = Number(item.itemQuantity) > 0 ? IN_STOCK : OUT_OF_STOCK;

  const offers =
    low < high
      ? {
          "@type": "AggregateOffer",
          lowPrice: low,
          highPrice: high,
          offerCount: prices.length,
          priceCurrency: currency,
          availability,
        }
      : {
          "@type": "Offer",
          price: low,
          priceCurrency: currency,
          availability,
          url,
        };

  const data = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.itemName,
    sku: item._id,
    url,
    offers,
  };
  const description = clipText(item.itemDescription, 5000);
  if (description) data.description = description;
  if (images.length > 0) data.image = images;
  return data;
}
