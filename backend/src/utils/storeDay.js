// The store's time zone: a "day" starts at midnight in Palestine,
// not at midnight UTC (that would be 2 or 3 in the morning there).
const STORE_TIME_ZONE = "Asia/Hebron";

// "en-CA" writes dates as YYYY-MM-DD
const dayFormat = new Intl.DateTimeFormat("en-CA", {
  timeZone: STORE_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

// The store's date for a moment, e.g. "2026-12-17"
function storeDay(date = new Date()) {
  return dayFormat.format(date);
}

module.exports = { storeDay, STORE_TIME_ZONE };
