const express = require("express");
const router = express.Router();
const itemController = require("../controllers/itemController");
const { verifyToken } = require("../middlewares/authMiddleware");
const { addLimiter, createLimiter } = require("../middlewares/rateLimiter");
const { requireRole } = require("../middlewares/requireRole");
const { validateItemInput } = require("../middlewares/validateItemInput");
const { validateObjectId } = require("../middlewares/validateObjectId");

// Mounted at /api/items

router.get("/", createLimiter(300), itemController.getItemsData);

router.post(
  "/",
  addLimiter,
  verifyToken,
  requireRole("admin", "moderator", "super_admin"),
  validateItemInput,
  itemController.addItem,
);

// A product page was opened: counts once per guestId per day (private stat).
// 60 per 15 minutes per IP: enough for real browsing, and it stops one
// person from making up many guestIds to push a product's views up.
router.post(
  "/:id/views",
  createLimiter(60),
  validateObjectId("id"),
  itemController.recordItemView,
);

router.put(
  "/:id",
  createLimiter(50),
  verifyToken,
  requireRole("admin", "moderator", "super_admin"),
  validateObjectId("id"),
  validateItemInput,
  itemController.editItem,
);

router.delete(
  "/:id",
  createLimiter(300),
  verifyToken,
  requireRole("admin", "moderator", "super_admin"),
  validateObjectId("id"),
  itemController.deleteItem,
);

module.exports = router;
