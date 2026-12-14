const mongoose = require("mongoose");
const { ITEM_LIMITS } = require("../utils/constants");

const imageSubSchema = new mongoose.Schema(
  {
    imageURL: { type: String, required: true },
  },
  { _id: false },
);

const itemSchema = new mongoose.Schema(
  {
    images: {
      type: [imageSubSchema],
      default: [],
      validate: {
        validator: function (val) {
          return val.length <= 6;
        },
        message: "لا يمكن إضافة أكثر من 6 صور للمنتج.",
      },
    },
    itemName: { type: String, required: true },
    itemPrice: { type: Number, required: true, min: 0 },
    itemQuantity: { type: Number, default: 0, min: 0 },
    // وصف اختياري (المقاس، الخامة، اللون...). المنتجات القديمة قد لا تحمله:
    // مع ‎.lean()‎ لا يُملأ الافتراضي، فالفرونت يعامل الغائب كأنه ""
    itemDescription: {
      type: String,
      default: "",
      trim: true,
      maxlength: ITEM_LIMITS.MAX_DESCRIPTION_LENGTH,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);

module.exports = mongoose.model("Item", itemSchema);
