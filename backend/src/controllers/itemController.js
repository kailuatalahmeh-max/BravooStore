const mongoose = require("mongoose");
const Item = require("../models/Item");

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
