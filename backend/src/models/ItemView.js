const mongoose = require("mongoose");

// One row per (product, guest, day): the proof that this guest's view of
// this product was already counted today, so Item.views goes up once per
// guestId per day. The rows are only needed for a day, so MongoDB deletes
// them by itself after 3 days (TTL index on createdAt).
const ItemViewSchema = new mongoose.Schema({
  itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
  guestId: { type: String, required: true },
  // The store's day, e.g. "2026-12-17" (see utils/storeDay.js)
  day: { type: String, required: true },
  createdAt: { type: Date, default: Date.now },
});

// Unique: two requests at the same time can't both count
ItemViewSchema.index({ itemId: 1, guestId: 1, day: 1 }, { unique: true });
ItemViewSchema.index({ createdAt: 1 }, { expireAfterSeconds: 3 * 24 * 60 * 60 });

module.exports = mongoose.model("ItemView", ItemViewSchema);
