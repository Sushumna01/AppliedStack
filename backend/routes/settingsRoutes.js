const express = require("express");
const router = express.Router();

const { protect } = require("../middleware/authMiddleware");
const {
  getProfile,
  updateProfile,
  changePassword,
  getNotificationPreferences,
  updateNotificationPreferences
} = require("../controllers/settingsController");

router.get("/profile", protect, getProfile);
router.put("/profile", protect, updateProfile);

router.put("/password", protect, changePassword);

router.get("/notifications", protect, getNotificationPreferences);
router.put("/notifications", protect, updateNotificationPreferences);

module.exports = router;
