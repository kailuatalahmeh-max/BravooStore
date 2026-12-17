const { ITEM_LIMITS } = require("../utils/constants");
const { parseItemVariants } = require("../utils/parseItemVariants");

exports.validateItemInput = (req, res, next) => {
  try {
    const itemName = String(req.body.itemName || "").trim();
    const itemPrice = Number(req.body.itemPrice);
    const itemQuantity = Number(req.body.itemQuantity);

    // الوصف اختياري. غير مُرسل ← undefined (عند التعديل يبقى الوصف القديم،
    // عند الإضافة يصبح ""). "" مُرسل عمداً ← يمسح الوصف.
    // يجب أن يكون نصاً: كائن أو مصفوفة ← 400
    const rawDescription = req.body.itemDescription;
    const isDescriptionTypeInvalid =
      rawDescription !== undefined &&
      rawDescription !== null &&
      typeof rawDescription !== "string";
    const itemDescription =
      typeof rawDescription === "string"
        ? rawDescription.trim()
        : rawDescription === null
          ? ""
          : undefined;

    // How many units fit in one shipping package. Optional: not sent →
    // undefined (add: the model's default 1, edit: the old value stays)
    const rawUnits = req.body.unitsPerPackage;
    const unitsPerPackage =
      rawUnits === undefined || rawUnits === null ? undefined : rawUnits;
    const isUnitsInvalid =
      unitsPerPackage !== undefined &&
      (typeof unitsPerPackage !== "number" ||
        !Number.isInteger(unitsPerPackage) ||
        unitsPerPackage < 1 ||
        unitsPerPackage > ITEM_LIMITS.MAX_UNITS_PER_PACKAGE);

    // Options + variants are optional. With variants, the price and stock
    // come from them (the Item model works them out), so itemPrice and
    // itemQuantity are not needed
    const parsedVariants = parseItemVariants(req.body);
    if (parsedVariants.error) {
      return res
        .status(400)
        .json({ success: false, message: parsedVariants.error });
    }
    const { options, variants } = parsedVariants;
    const hasVariants = variants?.length > 0;

    let images = [];

    if (Array.isArray(req.body.images) && req.body.images.length > 0) {
      images = req.body.images
        .map((img) => ({
          imageURL: String(img.imageURL || "").trim(),
        }))
        .filter((img) => img.imageURL.length > 0);
    }

    const isPriceInvalid =
      Number.isNaN(itemPrice) ||
      !Number.isFinite(itemPrice) ||
      itemPrice < 0 ||
      itemPrice > ITEM_LIMITS.MAX_PRICE;

    const isNameInvalid =
      itemName.length === 0 || itemName.length > ITEM_LIMITS.MAX_NAME_LENGTH;

    let isImageInvalid = images.length === 0;
    if (!isImageInvalid) {
      for (let img of images) {
        const url = img.imageURL;
        if (url.length > ITEM_LIMITS.MAX_URL_LENGTH) {
          isImageInvalid = true;
          break;
        }
        try {
          const parsedUrl = new URL(url);
          if (!["http:", "https:"].includes(parsedUrl.protocol)) {
            isImageInvalid = true;
            break;
          }
        } catch {
          isImageInvalid = true;
          break;
        }
      }
    }

    const validationRules = [
      {
        condition: isNameInvalid || isImageInvalid,
        message: "اسم المنتج ورابط الصورة مطلوبان",
      },
      {
        condition: itemName.length > ITEM_LIMITS.MAX_NAME_LENGTH,
        message: `اسم المنتج يجب ألا يتجاوز ${ITEM_LIMITS.MAX_NAME_LENGTH} حرفاً`,
      },
      {
        condition: isImageInvalid,
        message: "رابط الصورة غير صالح أو يتجاوز الحد المسموح",
      },
      {
        condition: !hasVariants && isPriceInvalid,
        message: "السعر غير صالح أو يتجاوز الحد المسموح",
      },
      {
        condition:
          !hasVariants &&
          (Number.isNaN(itemQuantity) || !Number.isInteger(itemQuantity)),
        message: "الكمية يجب أن تكون عدداً صحيحاً",
      },
      {
        condition:
          !hasVariants &&
          (itemQuantity < 0 || itemQuantity > ITEM_LIMITS.MAX_QUANTITY),
        message: `الكمية يجب أن تكون بين 0 و${ITEM_LIMITS.MAX_QUANTITY}`,
      },
      {
        condition: isUnitsInvalid,
        message: `عدد القطع في الطرد يجب أن يكون عدداً صحيحاً بين 1 و${ITEM_LIMITS.MAX_UNITS_PER_PACKAGE}`,
      },
      {
        condition: images.length > ITEM_LIMITS.MAX_IMAGES_PER_ITEM,
        message: `الحد الأقصى للصور هو ${ITEM_LIMITS.MAX_IMAGES_PER_ITEM} صور`,
      },
      {
        condition: isDescriptionTypeInvalid,
        message: "وصف المنتج يجب أن يكون نصاً",
      },
      {
        condition:
          typeof itemDescription === "string" &&
          itemDescription.length > ITEM_LIMITS.MAX_DESCRIPTION_LENGTH,
        message: `وصف المنتج يجب ألا يتجاوز ${ITEM_LIMITS.MAX_DESCRIPTION_LENGTH} حرفاً`,
      },
    ];

    const firstError = validationRules.find((rule) => rule.condition);

    if (firstError) {
      return res.status(400).json({
        success: false,
        message: firstError.message || "بيانات الإدخال غير صالحة",
      });
    }

    req.validatedData = {
      itemName,
      // undefined with variants: the model sets them from the variants
      itemPrice: hasVariants ? undefined : itemPrice,
      itemQuantity: hasVariants ? undefined : itemQuantity,
      images,
      itemDescription,
      unitsPerPackage,
      options,
      variants,
    };

    next();
  } catch (error) {
    next(error);
  }
};
