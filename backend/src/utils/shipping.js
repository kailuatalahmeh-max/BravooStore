/*
  Shipping: the customer pays a fee for each package.

  Packages are counted per product: the quantities of all its lines
  (all its variants together) are added, then divided by how many units
  fit in one package (unitsPerPackage), rounded up. The products' packages
  are then added.

    3 chairs (2 per package)            → 2 packages
    1 grey + 1 beige chair (2 per pkg)  → 1 package (same product)
    1 sofa (1 per package) + 1 chair    → 2 packages

  The same code is in frontend/src/utils/shipping.js (for the cart page).
*/

// Money with 2 decimals at most (0.1 + 0.2 → 0.3)
const roundMoney = (value) => Math.round(value * 100) / 100;

// Products saved before unitsPerPackage was added have no value: 1 per package
const unitsOf = (line) => {
  const units = Number(line.unitsPerPackage);
  return Number.isInteger(units) && units >= 1 ? units : 1;
};

// lines: [{ itemId, quantity, unitsPerPackage }]
function countPackages(lines) {
  const byItem = new Map();
  for (const line of lines) {
    const key = String(line.itemId);
    const entry = byItem.get(key) || { quantity: 0, units: unitsOf(line) };
    entry.quantity += line.quantity;
    byItem.set(key, entry);
  }

  let packages = 0;
  for (const { quantity, units } of byItem.values()) {
    packages += Math.ceil(quantity / units);
  }
  return packages;
}

// lines: [{ itemId, itemPrice, quantity, unitsPerPackage }]
function orderTotals(lines, feePerPackage = 0) {
  const fee = Number.isFinite(feePerPackage) && feePerPackage > 0 ? feePerPackage : 0;

  const itemsTotal = roundMoney(
    lines.reduce((sum, line) => sum + line.quantity * line.itemPrice, 0),
  );
  const packages = countPackages(lines);
  const shippingFee = roundMoney(packages * fee);

  return {
    itemsTotal,
    packages,
    shippingFee,
    totalPrice: roundMoney(itemsTotal + shippingFee),
  };
}

module.exports = { countPackages, orderTotals, roundMoney };
