// ===== EXPORT ROUTES =====
// BloodFinder AI - Excel Export & Import Routes

const express = require("express");
const router = express.Router();

const {
  exportSearchHistory,
  exportDonors,
  importDonors,
} = require("../controllers/exportcontroller");
const { protect, authorize } = require("../middleware/auth");

// Public: download search history as Excel
router.get("/search-history", exportSearchHistory);

// Admin / authenticated: export all donors as Excel
router.get("/donors", protect, exportDonors);

// Admin only: import donors from Excel file
// Request body: { fileName: "donors.xlsx", data: "<base64-string>" }
router.post("/import-donors", protect, authorize("admin"), importDonors);

module.exports = router;
