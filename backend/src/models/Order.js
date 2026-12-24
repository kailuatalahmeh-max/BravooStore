const mongoose = require("mongoose");
const { ITEM_LIMITS, CURRENCIES } = require("../utils/constants");
const { GOVERNORATES } = require("../utils/governorates");

const ConfirmationSchema = new mongoose.Schema(
  {
    code: { type: String, required: true },
    status: {
      type: String,
      required: true,
      default: "pending",
      enum: ["pending", "confirmed", "expired"],
    },
    expiresAt: { type: Date, required: true },
    confirmedAt: { type: Date },
    method: { type: String, enum: ["whatsapp_bot", "manual"] },
  },
  { _id: false },
);

const OrderSchema = new mongoose.Schema(
  {
    customerName: { type: String, required: true },
    phoneNumber: { type: String, required: true },
    // The governorate of the customer's city (the delivery place). Orders made
    // before delivery areas were added have none: their region is a Hebron town.
    governorate: { type: String, enum: GOVERNORATES.map((g) => g.value) },
    // The city (one of the governorate's cities)
    region: { type: String, required: true },
    items: {
      type: [
        {
          itemName: { type: String, required: true },
          itemPrice: { type: Number, required: true },
          quantity: { type: Number, required: true, min: 1 },
          itemId: { type: mongoose.Schema.Types.ObjectId, required: true },
          // Only for a product with variants: which one was bought, and its
          // values at that time (e.g. "رمادي / كبير"), kept even if it changes
          variantId: { type: mongoose.Schema.Types.ObjectId },
          variantLabel: { type: String },
          unitsPerPackage: {
            type: Number,
            required: true,
            min: 1,
            max: ITEM_LIMITS.MAX_UNITS_PER_PACKAGE,
          },
        },
      ],
      required: true,
      validate: {
        validator: (val) => val.length > 0,
        message: "الطلب لازم يحتوي على منتج واحد على الأقل.",
      },
    },

    itemsTotal: { type: Number, required: true, min: 0 },
    packages: { type: Number, required: true, min: 1 },
    shippingFee: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true },
    // The store currency when the order was made (Store settings), so the
    // order keeps its sign if the store currency changes later.
    // Orders made before this was added have none: they were in ILS.
    currency: { type: String, enum: CURRENCIES.map((c) => c.value) },

    status: {
      type: String,
      required: true,
      default: "Pending",
      enum: ["Pending", "Accepted", "Delivered", "Cancelled"],
    },
    confirmation: { type: ConfirmationSchema },
    // Set when the order is cancelled: by the customer (POST /api/orders/cancel),
    // by an admin (PATCH /api/orders/:orderId), or by the server when the
    // WhatsApp confirmation expired ("system"). Removed if it is opened again.
    cancelledAt: { type: Date },
    cancelledBy: { type: String, enum: ["customer", "admin", "system"] },
    // true when this order's units are in the products' soldCount (every order
    // made since soldCount was added, or an old one opened again after a
    // cancel). Cancelling lowers soldCount only when it is true.
    salesCounted: { type: Boolean, default: false },
  },
  { timestamps: true },
);

OrderSchema.index({ phoneNumber: 1, createdAt: -1 });

OrderSchema.index({ "confirmation.code": 1 }, { unique: true, sparse: true });

OrderSchema.index({ "confirmation.status": 1, "confirmation.expiresAt": 1 });

module.exports = mongoose.model("Order", OrderSchema);
