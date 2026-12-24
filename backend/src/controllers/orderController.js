const mongoose = require("mongoose");
const Order = require("../models/Order");
const Item = require("../models/Item");
const Cart = require("../models/Cart");
const {
  createConfirmation,
  buildWhatsAppUrl,
  confirmOrderByCode,
} = require("../services/orderConfirmation.service");
const {
  returnStock,
  takeStock,
  takeStockQuery,
} = require("../services/stock.service");
const {
  findVariantById,
  readVariantId,
  resolveVariant,
  variantErrorBody,
  variantLabel,
} = require("../utils/variants");
const { orderTotals } = require("../utils/shipping");

const CONFIRM_ERRORS = {
  INVALID_CODE: { status: 400, message: "رمز التأكيد غير صالح!" },
  NOT_FOUND: { status: 404, message: "لا يوجد طلب بهذا الرمز!" },
  ALREADY_CONFIRMED: { status: 409, message: "هذا الطلب مؤكد مسبقاً" },
  EXPIRED: { status: 410, message: "انتهت صلاحية تأكيد هذا الطلب" },
  CANCELLED: { status: 409, message: "هذا الطلب ملغي، لا يمكن تأكيده" },
  PHONE_MISMATCH: {
    status: 400,
    message: "رقم المرسل لا يطابق رقم الطلب!",
  },
};

exports.directPurchase = async (req, res, next) => {
  try {
    const { purchaseDetails } = req;

    const { itemId, quantity } = req.body;

    const { fullName, countryCode, phoneNumber, region, governorate } =
      purchaseDetails;

    if (!itemId || !Number.isInteger(quantity) || quantity <= 0) {
      return res.status(400).json({
        success: false,
        message: "يرجى التأكد من تعبئة كافة البيانات بشكل صحيح!",
      });
    }

    if (!mongoose.Types.ObjectId.isValid(itemId)) {
      return res.status(400).json({
        success: false,
        message: "معرّف المنتج غير صالح!",
      });
    }

    const { variantId, error: variantIdError } = readVariantId(
      req.body.variantId,
    );
    if (variantIdError) {
      return res.status(400).json(variantErrorBody(variantIdError));
    }

    const notFound = () =>
      res.status(404).json({
        success: false,
        message: "المنتج غير موجود أو تم حذفه!",
      });

    // Check the variant choice first, so a missing one gets a clear message
    const item = await Item.findById(itemId).lean();
    if (!item) return notFound();

    const picked = resolveVariant(item, variantId);
    if (picked.error) {
      return res.status(400).json(variantErrorBody(picked.error));
    }

    // Take the stock in one atomic step (the variant's and the total)
    const { filter, update } = takeStockQuery({ itemId, variantId, quantity });
    const updatedItem = await Item.findOneAndUpdate(filter, update, {
      returnDocument: "after",
    });

    if (!updatedItem) {
      const itemExists = await Item.exists({ _id: itemId });
      if (!itemExists) return notFound();

      return res.status(400).json({
        success: false,
        message: "عذراً! الكمية المطلوبة غير متوفرة حالياً في المخزن.",
      });
    }

    // The price at the moment the stock was taken
    const variant = variantId && findVariantById(updatedItem, variantId);
    const unitPrice = variant ? variant.price : updatedItem.itemPrice;

    const orderItems = [
      {
        itemName: updatedItem.itemName,
        itemPrice: unitPrice,
        quantity: quantity,
        itemId: updatedItem._id,
        unitsPerPackage: updatedItem.unitsPerPackage ?? 1,
        ...(variant && {
          variantId: variant._id,
          variantLabel: variantLabel(updatedItem, variant),
        }),
      },
    ];
    const confirmation = createConfirmation();
    let newOrder;
    try {
      newOrder = await Order.create({
        customerName: fullName,
        phoneNumber: `${countryCode}${phoneNumber}`,
        governorate: governorate,
        region: region,
        items: orderItems,
        ...orderTotals(orderItems, req.shippingFeePerPackage),
        currency: req.storeCurrency,
        salesCounted: true, // takeStockQuery added it to soldCount
        confirmation: confirmation,
      });
    } catch (error) {
      // No transaction (a local MongoDB has none): give the stock back by hand
      await returnStock(orderItems);
      return next(error);
    }

    return res.status(201).json({
      success: true,
      message: "تم إنشاء الطلب! أكّد طلبك عبر واتساب",
      data: {
        orderId: newOrder._id,
        updatedItem: updatedItem,
        confirmCode: confirmation.code,
        expiresAt: confirmation.expiresAt,
        whatsappUrl: buildWhatsAppUrl(
          req.storeWhatsApp,
          confirmation.code,
          req.storeName,
        ),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.cartPurchase = async (req, res, next) => {
  try {
    const { guestId } = req.params;
    const { purchaseDetails } = req;

    const { fullName, countryCode, phoneNumber, region, governorate } =
      purchaseDetails;

    // Claim the cart: empty it in one atomic step. If the same cart is
    // checked out twice at the same time, only one request gets the items;
    // the other finds it empty, so no second order is made.
    const cart = await Cart.findOneAndUpdate(
      { guestId, "items.0": { $exists: true } },
      { $set: { items: [] } },
      { returnDocument: "before" },
    ).lean();

    if (!cart) {
      return res.status(404).json({
        success: false,
        message: "السلة فارغة أو غير موجودة!",
      });
    }

    // The checkout failed: give the items back to the cart, unless the
    // customer has already put new items in it meanwhile
    const claimedItems = cart.items.map(({ itemId, variantId, quantity }) => ({
      itemId,
      quantity,
      ...(variantId && { variantId }),
    }));
    const restoreCart = () =>
      Cart.updateOne(
        { guestId, items: { $size: 0 } },
        { $set: { items: claimedItems } },
      );

    try {
      await Cart.populate(cart, { path: "items.itemId" });
    } catch (error) {
      await restoreCart();
      throw error;
    }

    const hasMissingItem = cart.items.some((item) => !item.itemId);
    if (hasMissingItem) {
      await restoreCart();
      return res.status(400).json({
        success: false,
        message:
          "عذراً، بعض المنتجات في سلتك لم تعد متوفرة حالياً، يرجى تحديث السلة!",
      });
    }

    let order = {
      customerName: fullName,
      phoneNumber: `${countryCode}${phoneNumber}`,
      governorate: governorate,
      region: region,
      items: [],
      currency: req.storeCurrency,
    };

    for (const item of cart.items) {
      const product = item.itemId;

      // The product may have got variants, or lost the chosen one,
      // since it was put in the cart
      const picked = resolveVariant(product, item.variantId);
      if (picked.error) {
        await restoreCart();
        return res.status(400).json({
          success: false,
          code: picked.error,
          message: `المنتج "${product.itemName}" في سلتك تغيّر، يرجى تحديث السلة!`,
        });
      }

      const { variant } = picked;
      const available = variant ? variant.quantity : product.itemQuantity;
      if (item.quantity > available) {
        await restoreCart();
        return res.status(400).json({
          success: false,
          message: `الكمية المطلوبة من المنتج "${product.itemName}" غير متوفرة حالياً`,
        });
      }

      const unitPrice = variant ? variant.price : product.itemPrice;

      order.items.push({
        itemName: product.itemName,
        itemPrice: unitPrice,
        quantity: item.quantity,
        itemId: product._id,
        unitsPerPackage: product.unitsPerPackage ?? 1,
        ...(variant && {
          variantId: variant._id,
          variantLabel: variantLabel(product, variant),
        }),
      });
    }

    Object.assign(order, orderTotals(order.items, req.shippingFeePerPackage));

    // All or nothing: if one item ran out meanwhile, nothing is taken
    let stockTaken;
    try {
      stockTaken = await takeStock(order.items);
    } catch (error) {
      await restoreCart();
      throw error;
    }
    if (!stockTaken) {
      await restoreCart();
      return res.status(400).json({
        success: false,
        message:
          "عذراً، الكمية المتوفرة من بعض المنتجات في سلتك لم تعد كافية، يرجى تحديث السلة!",
      });
    }

    order.confirmation = createConfirmation();
    order.salesCounted = true; // takeStock added it to soldCount
    let orderCreated;
    try {
      orderCreated = await Order.create(order);
    } catch (error) {
      // No transaction (a local MongoDB has none): give the stock back by hand
      await returnStock(order.items);
      await restoreCart();
      return next(error);
    }

    res.status(201).json({
      success: true,
      message: "تم إنشاء الطلب! أكّد طلبك عبر واتساب",
      data: {
        orderId: orderCreated._id,
        confirmCode: order.confirmation.code,
        expiresAt: order.confirmation.expiresAt,
        whatsappUrl: buildWhatsAppUrl(
          req.storeWhatsApp,
          order.confirmation.code,
          req.storeName,
        ),
      },
    });
  } catch (error) {
    next(error);
  }
};

exports.getAllOrdersForAdmin = async (req, res, next) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    return res.status(200).json({ success: true, data: orders || [] });
  } catch (error) {
    next(error);
  }
};

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const allowedStatuses = ["Pending", "Accepted", "Delivered", "Cancelled"];

    const { orderId } = req.params;
    const { status } = req.body;

    if (!orderId || !status) {
      return res.status(400).json({
        success: false,
        message: " يرجى التأكد من إدخال البيانات بشكل صحيح",
      });
    }
    if (!mongoose.Types.ObjectId.isValid(orderId)) {
      return res
        .status(400)
        .json({ success: false, message: "معرّف الطلب غير صالح" });
    }

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "يرجى التأكد من إدخال حالة الطلب بشكل صحيح",
      });
    }

    const order = await Order.findById(orderId).lean();
    if (!order) {
      return res.status(404).json({
        success: false,
        message: "الطلب غير موجود!",
      });
    }
    // Define valid status transitions
    const TRANSITIONS = {
      Pending: ["Accepted", "Cancelled"],
      Accepted: ["Delivered", "Cancelled"],
      Delivered: ["Accepted"],
      Cancelled: ["Pending", "Accepted"], // Allow reopening a cancelled order
    };

    if (!(TRANSITIONS[order.status] || []).includes(status)) {
      return res.status(409).json({
        success: false,
        code: "INVALID_TRANSITION",
        message: "لا يمكن نقل الطلب إلى هذه الحالة",
      });
    }

    const wasCancelled = order.status === "Cancelled";
    const willCancel = status === "Cancelled";

    // Stock moves only when the order goes into or out of "Cancelled":
    //   → Cancelled: the stock comes back
    //   Cancelled →: the stock is taken again (refused if there is not enough)
    let update = { $set: { status } };
    if (!wasCancelled && willCancel) {
      update = {
        $set: { status, cancelledAt: new Date(), cancelledBy: "admin" },
      };
    } else if (wasCancelled && !willCancel) {
      // takeStock adds the units to soldCount again, so the order is
      // counted now (also an old order made before soldCount existed)
      update = {
        $set: { status, salesCounted: true },
        $unset: { cancelledAt: "", cancelledBy: "" },
      };
      const ok = await takeStock(order.items);
      if (!ok) {
        return res.status(400).json({
          success: false,
          code: "NOT_ENOUGH_STOCK",
          message: "المخزون غير كافٍ لإعادة فتح هذا الطلب",
        });
      }
    }

    // Update only if nobody changed the status in the meantime
    // (so two clicks at the same time move the stock only once)
    const updatedOrder = await Order.findOneAndUpdate(
      { _id: orderId, status: order.status },
      update,
      { returnDocument: "after", runValidators: true },
    );

    if (!updatedOrder) {
      if (wasCancelled && !willCancel) await returnStock(order.items);
      return res.status(409).json({
        success: false,
        code: "STATUS_CHANGED",
        message: "تم تغيير حالة الطلب للتو، حدّث الصفحة وحاول مرة أخرى",
      });
    }

    if (!wasCancelled && willCancel) {
      await returnStock(order.items, { countedSale: order.salesCounted === true });
    }

    return res.status(200).json({
      success: true,
      message: "تم تحديث حالة الطلب بنجاح",
      data: updatedOrder,
    });
  } catch (error) {
    next(error);
  }
};

exports.getOrderConfirmation = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .select("confirmation")
      .lean();

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "الطلب غير موجود!",
      });
    }

    // الطلبات القديمة ما فيها confirmation، فنعتبرها مؤكدة
    if (!order.confirmation) {
      return res.json({ success: true, data: { status: "confirmed" } });
    }

    let { status, expiresAt } = order.confirmation;

    if (status === "pending" && new Date(expiresAt) < new Date()) {
      status = "expired";
    }

    res.status(200).json({ success: true, data: { status, expiresAt } });
  } catch (error) {
    next(error);
  }
};

exports.confirmOrderManually = async (req, res, next) => {
  try {
    const { code, senderPhone } = req.body;

    const result = await confirmOrderByCode({
      code,
      senderPhone,
      method: "manual",
    });

    if (!result.ok) {
      const error = CONFIRM_ERRORS[result.reason];
      return res.status(error.status).json({
        success: false,
        code: result.reason,
        message: error.message,
      });
    }

    res.status(200).json({
      success: true,
      message: "تم تأكيد الطلب بنجاح",
      data: { orderId: result.order._id },
    });
  } catch (error) {
    next(error);
  }
};

exports.trackOrder = async (req, res, next) => {
  try {
    const { code, phoneNumber } = res.locals.tracking;
    const order = await Order.findOne({
      "confirmation.code": code,
      phoneNumber,
    });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "رمز التأكيد أو رقم الهاتف غير صحيح",
      });
    }

    res.status(200).json({
      success: true,
      data: order,
    });
  } catch (error) {
    next(error);
  }
};

// POST /api/orders/track-many: fresh data for the orders saved in the browser
// (one database query for all of them)
exports.trackManyOrders = async (req, res, next) => {
  try {
    const pairs = res.locals.trackMany;
    const validPairs = pairs.filter((p) => p.valid);

    let orders = [];
    if (validPairs.length > 0) {
      orders = await Order.find({
        $or: validPairs.map((p) => ({
          "confirmation.code": p.code,
          phoneNumber: p.phoneNumber,
        })),
      }).lean();
    }

    // code is unique, so code + phone points to one order at most
    const byKey = new Map(
      orders.map((o) => [`${o.confirmation.code}|${o.phoneNumber}`, o]),
    );

    // Same order and length as the request
    const data = pairs.map((p) => {
      if (!p.valid) return { ...p.input, status: "invalid" };

      const order = byKey.get(`${p.code}|${p.phoneNumber}`);
      if (!order) return { ...p.input, status: "notFound" };

      return { ...p.input, status: "found", order };
    });

    res.status(200).json({ success: true, data });
  } catch (error) {
    next(error);
  }
};

// POST /api/orders/cancel: the customer cancels an order with code + phone.
// Only "Pending" orders (the store did not accept them yet). The stock comes back.
exports.cancelOrder = async (req, res, next) => {
  try {
    const { code, phoneNumber } = res.locals.tracking;

    // One atomic step: two cancel clicks at the same time return the stock once
    const order = await Order.findOneAndUpdate(
      { "confirmation.code": code, phoneNumber, status: "Pending" },
      {
        $set: {
          status: "Cancelled",
          cancelledAt: new Date(),
          cancelledBy: "customer",
        },
      },
      { returnDocument: "after" },
    );

    if (!order) {
      const exists = await Order.exists({
        "confirmation.code": code,
        phoneNumber,
      });
      if (!exists) {
        return res.status(404).json({
          success: false,
          message: "رمز التأكيد أو رقم الهاتف غير صحيح",
        });
      }
      return res.status(409).json({
        success: false,
        code: "NOT_CANCELLABLE",
        message: "لا يمكن إلغاء هذا الطلب، تم قبوله أو إلغاؤه مسبقاً",
      });
    }

    await returnStock(order.items, { countedSale: order.salesCounted === true });

    res.status(200).json({
      success: true,
      message: "تم إلغاء الطلب",
      data: order,
    });
  } catch (error) {
    next(error);
  }
};
