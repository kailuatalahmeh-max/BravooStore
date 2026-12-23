const StoreSettings = require("../models/StoreSettings");
const { normalizePhone } = require("../utils/phone");
const {
  ITEM_LIMITS,
  STORE_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
} = require("../utils/constants");
const { roundMoney } = require("../utils/shipping");

// GET /api/store-settings (super_admin): the store's settings
exports.getStoreSettings = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne({ key: "main" })
      .select("storeName currency whatsappNumber shippingFeePerPackage updatedAt updatedBy")
      .populate("updatedBy", "fullName")
      .lean();

    res.status(200).json({
      success: true,
      data: {
        storeName: settings?.storeName || STORE_NAME.DEFAULT,
        currency: settings?.currency || DEFAULT_CURRENCY,
        whatsappNumber: settings?.whatsappNumber || null,
        shippingFeePerPackage: settings?.shippingFeePerPackage ?? 0,
        updatedAt: settings?.updatedAt || null,
        updatedBy: settings?.updatedBy?.fullName || null,
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/store-settings/public (everyone): the store's name (home page
// title and browser tab), the currency (the sign next to prices),
// the store's WhatsApp number,
// for the "Contact support" part of the site, and the shipping fee per
// package, for the cart total. None of them is secret: customers see the number
// in the WhatsApp link after buying, and the fee in their order.
// Nothing else is shown.
exports.getPublicStoreSettings = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne({ key: "main" })
      .select("storeName currency whatsappNumber shippingFeePerPackage")
      .lean();

    res.status(200).json({
      success: true,
      data: {
        storeName: settings?.storeName || STORE_NAME.DEFAULT,
        currency: settings?.currency || DEFAULT_CURRENCY,
        whatsappNumber: settings?.whatsappNumber || null,
        shippingFeePerPackage: settings?.shippingFeePerPackage ?? 0,
      },
    });
  } catch (error) {
    next(error);
  }
};

// "12.5", 12.5 → 12.5; "", null, true, {} → NaN
const toNumber = (v) =>
  typeof v === "number" || (typeof v === "string" && v.trim() !== "")
    ? Number(v)
    : NaN;

// "  Bravoo   Home " → "Bravoo Home"; a bad name → null.
// Only text, 2 to 50 characters, no line breaks, tabs or other control characters.
function cleanStoreName(value) {
  if (typeof value !== "string") return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  const name = value.replace(/\s+/g, " ").trim();
  if (name.length < STORE_NAME.MIN_LENGTH || name.length > STORE_NAME.MAX_LENGTH) {
    return null;
  }
  return name;
}

// PUT /api/store-settings (super_admin): save the store's settings
// Body: { "storeName": "Bravoo Home", "currency": "ILS", "whatsappNumber": "+970599123456", "shippingFeePerPackage": 20 }
// Each field is optional; a field not sent keeps its old value.
// The number can be changed, but not removed: with no number, all purchases stop.
exports.updateStoreSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const hasPhone = body.whatsappNumber !== undefined;
    const hasFee = body.shippingFeePerPackage !== undefined;
    const hasName = body.storeName !== undefined;
    const hasCurrency = body.currency !== undefined;

    const $set = { updatedBy: req.admin._id };

    // Nothing to save, or a bad number → the same answer as before
    if (hasPhone || (!hasFee && !hasName && !hasCurrency)) {
      const whatsappNumber = normalizePhone(body.whatsappNumber);
      if (!whatsappNumber) {
        return res.status(400).json({
          success: false,
          code: "INVALID_PHONE",
          message: "رقم واتساب المتجر غير صحيح، اختر كود الدولة وأدخل 9 أرقام",
        });
      }
      $set.whatsappNumber = whatsappNumber;
    }

    if (hasFee) {
      const fee = toNumber(body.shippingFeePerPackage);
      if (!Number.isFinite(fee) || fee < 0 || fee > ITEM_LIMITS.MAX_PRICE) {
        return res.status(400).json({
          success: false,
          code: "INVALID_SHIPPING_FEE",
          message: `رسوم الشحن لكل طرد يجب أن تكون رقماً بين 0 و${ITEM_LIMITS.MAX_PRICE}`,
        });
      }
      $set.shippingFeePerPackage = roundMoney(fee);
    }

    if (hasName) {
      const storeName = cleanStoreName(body.storeName);
      if (!storeName) {
        return res.status(400).json({
          success: false,
          code: "INVALID_STORE_NAME",
          message: `اسم المتجر يجب أن يكون من ${STORE_NAME.MIN_LENGTH} إلى ${STORE_NAME.MAX_LENGTH} حرفاً، في سطر واحد`,
        });
      }
      $set.storeName = storeName;
    }

    if (hasCurrency) {
      const found = CURRENCIES.find((c) => c.value === body.currency);
      if (!found) {
        return res.status(400).json({
          success: false,
          code: "INVALID_CURRENCY",
          message: `العملة غير مدعومة (المسموح: ${CURRENCIES.map((c) => c.value).join("، ")})`,
        });
      }
      $set.currency = found.value;
    }

    const settings = await StoreSettings.findOneAndUpdate(
      { key: "main" },
      { $set },
      { upsert: true, returnDocument: "after", runValidators: true },
    ).lean();

    res.status(200).json({
      success: true,
      message: "تم حفظ إعدادات المتجر",
      data: {
        storeName: settings.storeName || STORE_NAME.DEFAULT,
        currency: settings.currency || DEFAULT_CURRENCY,
        whatsappNumber: settings.whatsappNumber || null,
        shippingFeePerPackage: settings.shippingFeePerPackage ?? 0,
        updatedAt: settings.updatedAt,
        updatedBy: req.admin.fullName,
      },
    });
  } catch (error) {
    next(error);
  }
};
