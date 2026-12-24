const { COUNTRY_CODES } = require("../utils/constants");
const { isCityOf } = require("../utils/governorates");
const { cleanLocalPhone, isValidLocalPhone } = require("../utils/phone");

const INVISIBLE_UNICODE_REGEX = /[\u200B-\u200F\u202A-\u202E\uFEFF]/g;

function stripInvisibleChars(value) {
  return typeof value === "string"
    ? value.replace(INVISIBLE_UNICODE_REGEX, "")
    : value;
}

exports.validatePurchaseDetails = (req, res, next) => {
  const { purchaseDetails } = req.body;

  if (!purchaseDetails || typeof purchaseDetails !== "object") {
    return res.status(400).json({
      success: false,
      message: "بيانات الشراء غير صالحة!",
    });
  }

  const { fullName, countryCode, phoneNumber, region, governorate, city } =
    purchaseDetails;

  const clean = (value) =>
    typeof value === "string" ? stripInvisibleChars(value).trim() : "";

  // The place: a governorate, then a city. An old page sends only "region"
  // (one of Hebron's towns): it means the Hebron governorate.
  const cleanCity = clean(city) || clean(region);
  const cleanGovernorate = clean(governorate) || (clean(city) ? "" : "hebron");

  const cleanFullName =
    typeof fullName === "string" ? stripInvisibleChars(fullName).trim() : "";

  if (!cleanFullName || !phoneNumber || !cleanCity || !cleanGovernorate) {
    return res.status(400).json({
      success: false,
      message: "يرجى التأكد من تعبئة البيانات بشكل صحيح!",
    });
  }

  if (typeof phoneNumber !== "string") {
    return res.status(400).json({
      success: false,
      code: "INVALID_PHONE",
      message: "يرجى إدخال رقم هاتف صحيح",
    });
  }

  // نفس التنظيف المستخدم في صفحة "طلباتي": 0599 123-456 ← 599123456
  const cleanPhone = cleanLocalPhone(phoneNumber);

  if (!/^\d+$/.test(cleanPhone)) {
    return res.status(400).json({
      success: false,
      message: "رقم الهاتف غير صحيح",
    });
  }

  if (!isValidLocalPhone(cleanPhone)) {
    return res.status(400).json({
      success: false,
      message: "رقم الهاتف يجب أن يكون 9 أرقام",
    });
  }

  const countryFind = COUNTRY_CODES.find(
    (country) => country.value === countryCode,
  );
  if (!countryFind) {
    return res.status(400).json({
      success: false,
      message: "معرف الدولة غير مدعوم",
    });
  }

  if (!isCityOf(cleanGovernorate, cleanCity)) {
    return res.status(400).json({
      success: false,
      code: "INVALID_REGION",
      message: "المنطقة المدخلة غير مدعومة",
    });
  }

  req.purchaseDetails = {
    ...purchaseDetails,
    fullName: cleanFullName,
    governorate: cleanGovernorate,
    city: cleanCity,
    region: cleanCity, // the order's region is the city (as before)
    phoneNumber: cleanPhone,
  };

  next();
};
