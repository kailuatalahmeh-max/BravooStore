const StoreSettings = require("../models/StoreSettings");
const { STORE_NAME, DEFAULT_CURRENCY } = require("../utils/constants");

// يتأكد إن رقم واتساب المتجر موجود قبل أي عملية شراء
// ويحطه في req.storeWhatsApp عشان الكونترولر يستخدمه.
// كمان بيحط رسوم الشحن لكل طرد في req.shippingFeePerPackage (0 إذا مش محددة)
// واسم المتجر في req.storeName (لرسالة واتساب)
// وعملة المتجر في req.storeCurrency (تُحفظ مع الطلب)
exports.requireStoreWhatsApp = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne()
      .select("storeName currency whatsappNumber shippingFeePerPackage")
      .lean();

    if (!settings?.whatsappNumber) {
      return res.status(503).json({
        success: false,
        message: "الشراء غير متاح حالياً، يرجى المحاولة لاحقاً",
      });
    }

    req.storeWhatsApp = settings.whatsappNumber;
    req.shippingFeePerPackage = settings.shippingFeePerPackage ?? 0;
    req.storeName = settings.storeName || STORE_NAME.DEFAULT;
    req.storeCurrency = settings.currency || DEFAULT_CURRENCY;
    next();
  } catch (error) {
    next(error);
  }
};
