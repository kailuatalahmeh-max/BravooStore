const mongoose = require("mongoose");
const Item = require("../models/Item");
const ItemView = require("../models/ItemView");
const { UUID_V4_REGEX } = require("../utils/constants");
const { storeDay } = require("../utils/storeDay");

exports.getItemsData = async (req, res, next) => {
  try {
    const itemsData = await Item.find().lean();

    return res.status(200).json({
      success: true,
      itemsData: itemsData,
    });
  } catch (error) {
    next(error);
  }
};

exports.addItem = async (req, res, next) => {
  try {
    const {
      itemName,
      itemPrice,
      itemQuantity,
      images,
      itemDescription,
      unitsPerPackage,
      options,
      variants,
    } = req.validatedData;
    const newItem = await Item.create({
      itemName,
      itemPrice,
      itemQuantity,
      images,
      itemDescription: itemDescription ?? "",
      unitsPerPackage: unitsPerPackage ?? 1,
      options: options ?? [],
      variants: variants ?? [],
    });

    res.status(201).json({
      success: true,
      message: "تم إضافة المنتج بنجاح",
      data: newItem,
    });
  } catch (error) {
    next(error);
  }
};

exports.deleteItem = async (req, res, next) => {
  try {
    const itemId = req.params.id;

    const itemDeleted = await Item.findByIdAndDelete(itemId);
    if (!itemDeleted) {
      return res
        .status(404)
        .json({ success: false, message: "تعذر العثور على العنصر" });
    }
    return res
      .status(200)
      .json({ success: true, message: "تم حذف العنصر بنجاح" });
  } catch (error) {
    next(error);
  }
};

exports.editItem = async (req, res, next) => {
  try {
    const {
      itemName,
      itemPrice,
      itemQuantity,
      images,
      itemDescription,
      unitsPerPackage,
      options,
      variants,
    } = req.validatedData;

    const { id } = req.params;

    // Load + save() (not findByIdAndUpdate): the Item model's checks for
    // options/variants, and the price/stock from the variants, run on save only
    const itemUpdated = await Item.findById(id);

    if (!itemUpdated) {
      return res.status(404).json({
        success: false,
        message: "تعذر العثور على العنصر",
      });
    }

    itemUpdated.set({ images, itemName });
    // With variants these are undefined: the model works them out
    if (itemPrice !== undefined) itemUpdated.itemPrice = itemPrice;
    if (itemQuantity !== undefined) itemUpdated.itemQuantity = itemQuantity;
    // الوصف غير مُرسل ← يبقى القديم (لا نمسحه بالغلط)
    if (itemDescription !== undefined) {
      itemUpdated.itemDescription = itemDescription;
    }
    if (unitsPerPackage !== undefined) {
      itemUpdated.unitsPerPackage = unitsPerPackage;
    }
    // Options/variants not sent → the old ones stay
    if (options !== undefined) {
      itemUpdated.options = options;
      itemUpdated.variants = variants;
    }

    await itemUpdated.save();

    return res.status(200).json({
      success: true,
      message: "تم تعديل العنصر بنجاح",
      data: itemUpdated,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/items/:id/views  Body: { "guestId": "<uuid v4>" }
// The product page calls it when it opens. The view counts once per guestId
// per day (the store's day); later calls that day answer counted: false.
// The answer never shows the number of views (it is private, for the admins).
exports.recordItemView = async (req, res, next) => {
  try {
    const guestId = req.body?.guestId;
    if (typeof guestId !== "string" || !UUID_V4_REGEX.test(guestId)) {
      return res.status(400).json({
        success: false,
        message: "معرّف الجلسة غير صالح!",
      });
    }

    const itemId = req.params.id;
    if (!(await Item.exists({ _id: itemId }))) {
      return res.status(404).json({
        success: false,
        message: "تعذر العثور على العنصر",
      });
    }

    try {
      await ItemView.create({ itemId, guestId, day: storeDay() });
    } catch (error) {
      // Unique (itemId, guestId, day): already counted today
      if (error?.code === 11000) {
        return res.status(200).json({ success: true, data: { counted: false } });
      }
      throw error;
    }

    await Item.updateOne({ _id: itemId }, { $inc: { views: 1 } });
    return res.status(200).json({ success: true, data: { counted: true } });
  } catch (error) {
    next(error);
  }
};
