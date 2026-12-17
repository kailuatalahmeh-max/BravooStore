const mongoose = require("mongoose");
const { ITEM_LIMITS } = require("../utils/constants");

const imageSubSchema = new mongoose.Schema(
  {
    imageURL: { type: String, required: true },
  },
  { _id: false },
);

const optionSubSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: ITEM_LIMITS.MAX_OPTION_NAME_LENGTH,
      // The name is a key in each variant's "attributes" Map,
      // and Mongoose Map keys can't contain "." or start with "$"
      validate: {
        validator: (name) => !name.includes(".") && !name.startsWith("$"),
        message: "اسم الخيار لا يمكن أن يحتوي على نقطة (.) أو يبدأ بـ $",
      },
    },
    values: {
      type: [
        {
          type: String,
          required: true,
          trim: true,
          maxlength: ITEM_LIMITS.MAX_OPTION_VALUE_LENGTH,
        },
      ],
      validate: {
        validator: (val) =>
          val.length > 0 && val.length <= ITEM_LIMITS.MAX_VALUES_PER_OPTION,
        message: `كل خيار يحتاج من 1 إلى ${ITEM_LIMITS.MAX_VALUES_PER_OPTION} قيمة.`,
      },
    },
  },
  { _id: false },
);

const variantSubSchema = new mongoose.Schema({
  attributes: { type: Map, of: { type: String, trim: true }, required: true },
  price: { type: Number, required: true, min: 0, max: ITEM_LIMITS.MAX_PRICE },
  quantity: { type: Number, default: 0, min: 0, max: ITEM_LIMITS.MAX_QUANTITY },
  images: {
    type: [imageSubSchema],
    default: [],
    validate: {
      validator: (val) => val.length <= ITEM_LIMITS.MAX_IMAGES_PER_VARIANT,
      message: `لا يمكن إضافة أكثر من ${ITEM_LIMITS.MAX_IMAGES_PER_VARIANT} صور للمتغيّر.`,
    },
  },
});

const itemSchema = new mongoose.Schema(
  {
    images: {
      type: [imageSubSchema],
      default: [],
      validate: {
        validator: function (val) {
          return val.length <= ITEM_LIMITS.MAX_IMAGES_PER_ITEM;
        },
        message: `لا يمكن إضافة أكثر من ${ITEM_LIMITS.MAX_IMAGES_PER_ITEM} صور للمنتج.`,
      },
    },
    itemName: {
      type: String,
      required: true,
      trim: true,
      maxlength: ITEM_LIMITS.MAX_NAME_LENGTH,
    },
    itemPrice: {
      type: Number,
      required: true,
      min: 0,
      max: ITEM_LIMITS.MAX_PRICE,
    },
    // No max here: with variants it is the sum of the variants' stock,
    // which can be more than MAX_QUANTITY (each variant has that max)
    itemQuantity: {
      type: Number,
      default: 0,
      min: 0,
    },

    // كم قطعة من هذا المنتج بتنحط بطرد واحد
    unitsPerPackage: {
      type: Number,
      default: 1,
      required: true,
      min: 1,
      max: ITEM_LIMITS.MAX_UNITS_PER_PACKAGE,
      validate: {
        validator: Number.isInteger,
        message: "عدد القطع في الطرد لازم يكون رقم صحيح.",
      },
    },

    itemDescription: {
      type: String,
      default: "",
      trim: true,
      maxlength: ITEM_LIMITS.MAX_DESCRIPTION_LENGTH,
    },

    options: {
      type: [optionSubSchema],
      default: [],
      validate: {
        validator: (val) => val.length <= ITEM_LIMITS.MAX_OPTIONS_PER_ITEM,
        message: `لا يمكن إضافة أكثر من ${ITEM_LIMITS.MAX_OPTIONS_PER_ITEM} خيارات للمنتج.`,
      },
    },
    variants: {
      type: [variantSubSchema],
      default: [],
      validate: {
        validator: (val) => val.length <= ITEM_LIMITS.MAX_VARIANTS_PER_ITEM,
        message: `لا يمكن إضافة أكثر من ${ITEM_LIMITS.MAX_VARIANTS_PER_ITEM} متغيّر للمنتج.`,
      },
    },

    // Private counters, for the admin stats only (GET /api/dashboard/product-stats).
    // select: false → not loaded by normal queries (the public item list, the
    // cart, the purchase answer); toJSON below also drops them from answers.
    // They start at 0 when this was added (old orders are not counted).
    //   soldCount: units sold. Goes up when the stock is taken and down when
    //              it comes back (cancel, expired), in the same atomic step.
    //   views:     product page views, once per guestId per day (ItemView).
    soldCount: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
      validate: { validator: Number.isInteger, message: "soldCount must be a whole number" },
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
      select: false,
      validate: { validator: Number.isInteger, message: "views must be a whole number" },
    },
  },
  {
    timestamps: true,
    toJSON: {
      virtuals: true,
      flattenMaps: true,
      transform: (doc, ret) => {
        delete ret.soldCount;
        delete ret.views;
        return ret;
      },
    },
    toObject: { virtuals: true },
  },
);

// The first problem with the options/variants, or null.
// Returns { path, message } so it can be reported as a ValidationError (400).
function findVariantProblem({ options, variants }) {
  const optionNames = options.map((o) => o.name);

  if (new Set(optionNames).size !== optionNames.length) {
    return { path: "options", message: "يوجد خيار مكرر في نفس المنتج." };
  }

  for (const option of options) {
    if (new Set(option.values).size !== option.values.length) {
      return {
        path: "options",
        message: `يوجد قيمة مكررة في الخيار "${option.name}".`,
      };
    }
  }

  if (!options.length && variants.length) {
    return {
      path: "variants",
      message: "لا يمكن إضافة متغيّرات لمنتج بدون خيارات.",
    };
  }
  if (options.length && !variants.length) {
    return {
      path: "variants",
      message: "المنتج الذي له خيارات يحتاج متغيّرًا واحدًا على الأقل.",
    };
  }

  const seen = new Set();
  for (const variant of variants) {
    if (!variant.attributes || variant.attributes.size !== options.length) {
      return {
        path: "variants",
        message: "كل متغيّر يجب أن يحدد قيمة لكل خيار.",
      };
    }

    for (const option of options) {
      const value = variant.attributes.get(option.name);
      if (!option.values.includes(value)) {
        return {
          path: "variants",
          message: `قيمة غير صالحة للخيار "${option.name}".`,
        };
      }
    }

    const combo = options
      .map((o) => variant.attributes.get(o.name))
      .join(" / ");
    if (seen.has(combo)) {
      return { path: "variants", message: `المتغيّر "${combo}" مكرر.` };
    }
    seen.add(combo);
  }

  return null;
}

// Runs on create() and save() only, not on updateOne/findOneAndUpdate:
// so the item routes change items with save(), and the stock code changes
// a variant and the total together in one $inc (stock.service.js).
itemSchema.pre("validate", function () {
  const problem = findVariantProblem(this);
  if (problem) {
    this.invalidate(problem.path, problem.message);
    return;
  }

  // A product with variants: its price is the lowest variant price
  // ("from ..."), and its stock is the sum of the variants' stock
  if (this.variants.length) {
    this.itemQuantity = this.variants.reduce((sum, v) => sum + v.quantity, 0);
    this.itemPrice = Math.min(...this.variants.map((v) => v.price));
  }
});

itemSchema.methods.findVariant = function (selection) {
  return this.variants.find((v) =>
    this.options.every((o) => v.attributes.get(o.name) === selection[o.name]),
  );
};

module.exports = mongoose.model("Item", itemSchema);
