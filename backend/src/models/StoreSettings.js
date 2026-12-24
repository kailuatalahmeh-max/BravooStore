const mongoose = require("mongoose");
const { normalizePhone } = require("../utils/phone");
const {
  ITEM_LIMITS,
  STORE_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
  TIME_REGEX,
} = require("../utils/constants");
const { GOVERNORATES, isCityOf } = require("../utils/governorates");

// ساعات التواصل: وقتان معاً دائماً (من / إلى)، مثل 09:00 و 18:00
const ContactHoursSchema = new mongoose.Schema(
  {
    from: { type: String, required: true, match: TIME_REGEX },
    to: { type: String, required: true, match: TIME_REGEX },
  },
  { _id: false },
);

// منطقة توصيل واحدة: محافظة ومدنها التي يوصل لها المتجر
const DeliveryZoneSchema = new mongoose.Schema(
  {
    governorate: {
      type: String,
      required: true,
      enum: GOVERNORATES.map((g) => g.value),
    },
    cities: {
      type: [String],
      validate: {
        validator: function (cities) {
          return cities.length > 0 && cities.every((c) => isCityOf(this.governorate, c));
        },
        message: "مدن التوصيل يجب أن تكون من هذه المحافظة",
      },
    },
  },
  { _id: false },
);

const StoreSettingsSchema = new mongoose.Schema(
  {
    // مفتاح ثابت: يضمن إنه في مستند إعدادات واحد بس للمتجر كله
    key: {
      type: String,
      default: "main",
      unique: true,
      immutable: true,
    },

    // رقم واتساب المتجر بنفس صيغة normalizePhone، مثل: +970599123456
    whatsappNumber: {
      type: String,
      trim: true,
      set: (value) => normalizePhone(value) ?? value,
      validate: {
        validator: (value) => normalizePhone(value) === value,
        message: "رقم واتساب المتجر غير صحيح",
      },
    },

    // اسم المتجر (الصفحة الرئيسية، عنوان المتصفح، رسالة واتساب).
    // إذا لم يُحفظ: STORE_NAME.DEFAULT
    storeName: {
      type: String,
      trim: true,
      minlength: STORE_NAME.MIN_LENGTH,
      maxlength: STORE_NAME.MAX_LENGTH,
    },

    // عملة المتجر (فقط الرمز بجانب الأسعار، لا يحوّل الأسعار)
    currency: {
      type: String,
      enum: CURRENCIES.map((c) => c.value),
      default: DEFAULT_CURRENCY,
    },

    // ساعات التواصل مع المتجر. null = غير محددة (لا تظهر للزبائن)
    contactHours: { type: ContactHoursSchema, default: null },

    // أين يوصل المتجر: محافظات ومدنها. غير محفوظة = DEFAULT_DELIVERY_AREA
    // (كل مدن الخليل)
    deliveryArea: { type: [DeliveryZoneSchema], default: undefined },

    // رسوم الشحن لكل طرد (الطلب يدفع: عدد الطرود × هذا المبلغ). 0 = شحن مجاني
    shippingFeePerPackage: {
      type: Number,
      default: 0,
      min: 0,
      max: ITEM_LIMITS.MAX_PRICE,
    },

    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "Admin" },
  },
  { timestamps: true },
);

module.exports = mongoose.model("StoreSettings", StoreSettingsSchema);