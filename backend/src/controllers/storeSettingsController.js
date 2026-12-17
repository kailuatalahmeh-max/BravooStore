const StoreSettings = require("../models/StoreSettings");
const { normalizePhone } = require("../utils/phone");
const { ITEM_LIMITS } = require("../utils/constants");
const { roundMoney } = require("../utils/shipping");

// GET /api/store-settings (super_admin): the store's settings
exports.getStoreSettings = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne({ key: "main" })
      .select("whatsappNumber shippingFeePerPackage updatedAt updatedBy")
      .populate("updatedBy", "fullName")
      .lean();

    res.status(200).json({
      success: true,
      data: {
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

// GET /api/store-settings/public (everyone): the store's WhatsApp number,
// for the "Contact support" part of the site, and the shipping fee per
// package, for the cart total. Neither is secret: customers see the number
// in the WhatsApp link after buying, and the fee in their order.
// Nothing else is shown.
exports.getPublicStoreSettings = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne({ key: "main" })
      .select("whatsappNumber shippingFeePerPackage")
      .lean();

    res.status(200).json({
      success: true,
      data: {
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

// PUT /api/store-settings (super_admin): save the store's settings
// Body: { "whatsappNumber": "+970599123456", "shippingFeePerPackage": 20 }
// Each field is optional; a field not sent keeps its old value.
// The number can be changed, but not removed: with no number, all purchases stop.
exports.updateStoreSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const hasPhone = body.whatsappNumber !== undefined;
    const hasFee = body.shippingFeePerPackage !== undefined;

    const $set = { updatedBy: req.admin._id };

    // Nothing to save, or a bad number → the same answer as before
    if (hasPhone || !hasFee) {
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

    const settings = await StoreSettings.findOneAndUpdate(
      { key: "main" },
      { $set },
      { upsert: true, returnDocument: "after", runValidators: true },
    ).lean();

    res.status(200).json({
      success: true,
      message: "تم حفظ إعدادات المتجر",
      data: {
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
