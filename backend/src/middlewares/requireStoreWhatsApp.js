const StoreSettings = require("../models/StoreSettings");
const { STORE_NAME, DEFAULT_CURRENCY } = require("../utils/constants");
const {
  DEFAULT_DELIVERY_AREA,
  isInDeliveryArea,
} = require("../utils/governorates");

// يتأكد إن رقم واتساب المتجر موجود قبل أي عملية شراء
// ويحطه في req.storeWhatsApp عشان الكونترولر يستخدمه.
// كمان بيحط رسوم الشحن لكل طرد في req.shippingFeePerPackage (0 إذا مش محددة)
// واسم المتجر في req.storeName (لرسالة واتساب)
// وعملة المتجر في req.storeCurrency (تُحفظ مع الطلب)
// ويرفض الطلب إذا المتجر لا يوصل إلى محافظة ومدينة الزبون (منطقة التوصيل)
exports.requireStoreWhatsApp = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne()
      .select("storeName currency whatsappNumber shippingFeePerPackage deliveryArea")
      .lean();

    if (!settings?.whatsappNumber) {
      return res.status(503).json({
        success: false,
        message: "الشراء غير متاح حالياً، يرجى المحاولة لاحقاً",
      });
    }

    // req.purchaseDetails comes from validatePurchaseDetails (before this)
    const area = settings.deliveryArea?.length ? settings.deliveryArea : DEFAULT_DELIVERY_AREA;
    const { governorate, city } = req.purchaseDetails || {};
    if (!isInDeliveryArea(area, governorate, city)) {
      return res.status(400).json({
        success: false,
        code: "NOT_IN_DELIVERY_AREA",
        message: "عذراً، المتجر لا يوصل إلى هذه المنطقة حالياً",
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
