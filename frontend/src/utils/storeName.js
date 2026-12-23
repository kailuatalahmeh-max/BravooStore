// The store's name (Store settings). Same rules as the backend
// (STORE_NAME in backend/src/utils/constants.js and cleanStoreName).
export const STORE_NAME = {
  DEFAULT: "Bravoo Home",
  MIN_LENGTH: 2,
  MAX_LENGTH: 50,
};

// "  Bravoo   Home " → "Bravoo Home"; a bad name → null.
// One line only (no line breaks, tabs or other control characters).
export function cleanStoreName(value) {
  if (typeof value !== "string") return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  const name = value.replace(/\s+/g, " ").trim();
  if (name.length < STORE_NAME.MIN_LENGTH || name.length > STORE_NAME.MAX_LENGTH) {
    return null;
  }
  return name;
}
