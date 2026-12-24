const StoreSettings = require("../models/StoreSettings");
const { normalizePhone } = require("../utils/phone");
const {
  ITEM_LIMITS,
  STORE_NAME,
  CURRENCIES,
  DEFAULT_CURRENCY,
  TIME_REGEX,
} = require("../utils/constants");
const {
  GOVERNORATES,
  isCityOf,
  DEFAULT_DELIVERY_AREA,
} = require("../utils/governorates");
const { roundMoney } = require("../utils/shipping");

// GET /api/store-settings (super_admin): the store's settings
exports.getStoreSettings = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne({ key: "main" })
      .select("storeName currency whatsappNumber contactHours deliveryArea shippingFeePerPackage updatedAt updatedBy")
      .populate("updatedBy", "fullName")
      .lean();

    res.status(200).json({
      success: true,
      data: {
        storeName: settings?.storeName || STORE_NAME.DEFAULT,
        currency: settings?.currency || DEFAULT_CURRENCY,
        whatsappNumber: settings?.whatsappNumber || null,
        contactHours: hoursOf(settings),
        deliveryArea: areaOf(settings),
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
// the delivery area (the governorate and city lists at checkout),
// the store's WhatsApp number and contact hours ("Contact support"),
// for the "Contact support" part of the site, and the shipping fee per
// package, for the cart total. None of them is secret: customers see the number
// in the WhatsApp link after buying, and the fee in their order.
// Nothing else is shown.
exports.getPublicStoreSettings = async (req, res, next) => {
  try {
    const settings = await StoreSettings.findOne({ key: "main" })
      .select("storeName currency whatsappNumber contactHours deliveryArea shippingFeePerPackage")
      .lean();

    res.status(200).json({
      success: true,
      data: {
        storeName: settings?.storeName || STORE_NAME.DEFAULT,
        currency: settings?.currency || DEFAULT_CURRENCY,
        whatsappNumber: settings?.whatsappNumber || null,
        contactHours: hoursOf(settings),
        deliveryArea: areaOf(settings),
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

// The saved contact hours as { from, to }, or null when not set
function hoursOf(settings) {
  const hours = settings?.contactHours;
  return hours?.from && hours?.to ? { from: hours.from, to: hours.to } : null;
}

// Contact hours from the body: null removes them; otherwise both times
// "HH:MM" (24 hours), and "from" before "to". Returns
// { ok: true, value } (value is { from, to } or null) or { ok: false }.
function readContactHours(value) {
  if (value === null) return { ok: true, value: null };
  if (typeof value !== "object" || Array.isArray(value)) return { ok: false };
  const { from, to } = value;
  if (typeof from !== "string" || typeof to !== "string") return { ok: false };
  if (!TIME_REGEX.test(from) || !TIME_REGEX.test(to)) return { ok: false };
  if (from >= to) return { ok: false }; // "HH:MM" strings sort like times
  return { ok: true, value: { from, to } };
}

// The saved delivery area as [{ governorate, cities }], or the default
// (all of Hebron's towns) when none is saved
function areaOf(settings) {
  const area = settings?.deliveryArea;
  const zones = Array.isArray(area) && area.length > 0 ? area : DEFAULT_DELIVERY_AREA;
  return zones.map(({ governorate, cities }) => ({ governorate, cities: [...cities] }));
}

// The delivery area from the body: null goes back to the default; otherwise
// a list of { governorate, cities }: each governorate from the list and only
// once, each with one or more of its own cities, at least one city in all.
// Returns { ok: true, value } (value is the area in list order, or null) or
// { ok: false }.
function readDeliveryArea(value) {
  if (value === null) return { ok: true, value: null };
  if (!Array.isArray(value) || value.length === 0) return { ok: false };
  if (value.length > GOVERNORATES.length) return { ok: false };
  const chosen = new Map();
  for (const zone of value) {
    if (!zone || typeof zone !== "object" || Array.isArray(zone)) return { ok: false };
    const { governorate, cities } = zone;
    if (typeof governorate !== "string" || chosen.has(governorate)) return { ok: false };
    if (!Array.isArray(cities) || cities.length === 0) return { ok: false };
    if (new Set(cities).size !== cities.length) return { ok: false };
    if (!cities.every((c) => typeof c === "string" && isCityOf(governorate, c))) {
      return { ok: false };
    }
    chosen.set(governorate, cities);
  }
  // the same order as the lists
  const area = GOVERNORATES.filter((g) => chosen.has(g.value)).map((g) => ({
    governorate: g.value,
    cities: g.cities.map((c) => c.value).filter((c) => chosen.get(g.value).includes(c)),
  }));
  return { ok: true, value: area };
}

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
// Body: { "storeName": "Bravoo Home", "currency": "ILS", "contactHours": { "from": "09:00", "to": "18:00" }, "deliveryArea": [{ "governorate": "hebron", "cities": ["hebron", "dura"] }], "whatsappNumber": "+970599123456", "shippingFeePerPackage": 20 }
// Each field is optional; a field not sent keeps its old value.
// The number can be changed, but not removed: with no number, all purchases stop.
exports.updateStoreSettings = async (req, res, next) => {
  try {
    const body = req.body || {};
    const hasPhone = body.whatsappNumber !== undefined;
    const hasFee = body.shippingFeePerPackage !== undefined;
    const hasName = body.storeName !== undefined;
    const hasCurrency = body.currency !== undefined;
    const hasHours = body.contactHours !== undefined;
    const hasArea = body.deliveryArea !== undefined;

    const $set = { updatedBy: req.admin._id };
    const $unset = {};

    // Nothing to save, or a bad number → the same answer as before
    if (hasPhone || (!hasFee && !hasName && !hasCurrency && !hasHours && !hasArea)) {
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

    if (hasHours) {
      const hours = readContactHours(body.contactHours);
      if (!hours.ok) {
        return res.status(400).json({
          success: false,
          code: "INVALID_CONTACT_HOURS",
          message: "ساعات التواصل تحتاج وقتين (من / إلى) بصيغة HH:MM، ووقت البداية قبل وقت النهاية",
        });
      }
      $set.contactHours = hours.value;
    }

    if (hasArea) {
      const area = readDeliveryArea(body.deliveryArea);
      if (!area.ok) {
        return res.status(400).json({
          success: false,
          code: "INVALID_DELIVERY_AREA",
          message: "منطقة التوصيل تحتاج مدينة واحدة على الأقل، وكل مدينة من محافظتها",
        });
      }
      if (area.value) $set.deliveryArea = area.value;
      else $unset.deliveryArea = ""; // back to the default
    }

    const settings = await StoreSettings.findOneAndUpdate(
      { key: "main" },
      Object.keys($unset).length > 0 ? { $set, $unset } : { $set },
      { upsert: true, returnDocument: "after", runValidators: true },
    ).lean();

    res.status(200).json({
      success: true,
      message: "تم حفظ إعدادات المتجر",
      data: {
        storeName: settings.storeName || STORE_NAME.DEFAULT,
        currency: settings.currency || DEFAULT_CURRENCY,
        whatsappNumber: settings.whatsappNumber || null,
        contactHours: hoursOf(settings),
        deliveryArea: areaOf(settings),
        shippingFeePerPackage: settings.shippingFeePerPackage ?? 0,
        updatedAt: settings.updatedAt,
        updatedBy: req.admin.fullName,
      },
    });
  } catch (error) {
    next(error);
  }
};
