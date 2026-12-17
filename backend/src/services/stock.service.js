const Item = require("../models/Item");

// One order line ({ itemId, variantId?, quantity }) → the filter and update
// that take its stock in one atomic step. The product's private soldCount
// goes up in the same step, so it always matches the stock that was taken.
//   With a variant: the variant's stock and the product total go down together.
//   Without: only a product with no variants matches, so a product that has
//   variants can't be sold without choosing one.
function takeStockQuery({ itemId, variantId, quantity }) {
  if (variantId) {
    return {
      filter: {
        _id: itemId,
        variants: {
          $elemMatch: { _id: variantId, quantity: { $gte: quantity } },
        },
      },
      update: {
        $inc: {
          itemQuantity: -quantity,
          "variants.$.quantity": -quantity,
          soldCount: quantity,
        },
      },
    };
  }
  return {
    filter: {
      _id: itemId,
      itemQuantity: { $gte: quantity },
      "variants.0": { $exists: false },
    },
    update: { $inc: { itemQuantity: -quantity, soldCount: quantity } },
  };
}

// Give the order's quantities back to where they were taken from.
// A deleted item or variant is skipped (the stock has nowhere to go).
//
// countedSale: was this sale added to soldCount when the stock was taken?
//   true (default) → soldCount goes down too: a failed purchase, a rollback.
//   For a saved order, pass order.salesCounted === true: orders made before
//   soldCount existed were never counted (they have no salesCounted at all),
//   so cancelling them must not lower it.
async function returnStock(items, { countedSale = true } = {}) {
  if (!items?.length) return;
  await Item.bulkWrite(
    items.map(({ itemId, variantId, quantity }) => {
      const sold = countedSale ? { soldCount: -quantity } : {};
      return {
        updateOne: variantId
          ? {
              filter: { _id: itemId, "variants._id": variantId },
              update: {
                $inc: {
                  itemQuantity: quantity,
                  "variants.$.quantity": quantity,
                  ...sold,
                },
              },
            }
          : {
              filter: { _id: itemId, "variants.0": { $exists: false } },
              update: { $inc: { itemQuantity: quantity, ...sold } },
            },
      };
    }),
  );
}

// Take the order's quantities from the items again.
// All or nothing: if one line has not enough stock (or its item or variant
// was deleted), the lines already taken are given back, and it returns false.
async function takeStock(items) {
  const taken = [];
  for (const item of items) {
    const { filter, update } = takeStockQuery(item);
    const result = await Item.updateOne(filter, update);
    if (result.modifiedCount === 0) {
      await returnStock(taken);
      return false;
    }
    taken.push(item);
  }
  return true;
}

module.exports = { returnStock, takeStock, takeStockQuery };
