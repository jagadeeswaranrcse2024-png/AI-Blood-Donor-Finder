// ===== SEARCH HISTORY UTILITY =====
// BloodFinder AI - Search History (MongoDB + Excel dual save)
const mongoose = require("mongoose");
const ExcelJS = require("exceljs");
const path = require("path");

// ===== MONGODB SCHEMA =====
const searchHistorySchema = new mongoose.Schema(
  {
    searchTerm: { type: String },
    user: { type: String, default: "Guest" },
    bloodGroup: { type: String },
    location: { type: String },
  },
  { timestamps: true },
);

const SearchHistoryModel = mongoose.model("SearchHistory", searchHistorySchema);

// ===== EXCEL CONFIG =====
const EXCEL_FILE_PATH = path.join(__dirname, "search_history.xlsx");

// ===== HELPER: Ensure workbook with correct headers exists =====
async function ensureWorkbook() {
  const workbook = new ExcelJS.Workbook();

  try {
    await workbook.xlsx.readFile(EXCEL_FILE_PATH);
  } catch {
    // File doesn't exist yet — create a new worksheet with headers
    const worksheet = workbook.addWorksheet("Search History");
    worksheet.columns = [
      { header: "Date", key: "date", width: 25 },
      { header: "Blood Group", key: "bloodGroup", width: 15 },
      { header: "Location", key: "location", width: 25 },
      { header: "Search Term", key: "searchTerm", width: 30 },
      { header: "User", key: "user", width: 20 },
    ];
  }

  return workbook;
}

// ===== MAIN FUNCTION: Save search history to BOTH MongoDB and Excel =====
async function saveSearchHistory(data) {
  const {
    searchTerm = "",
    user = "Guest",
    bloodGroup = "Unknown",
    location = "Unknown",
  } = data || {};

  // 1. Save to MongoDB
  try {
    await SearchHistoryModel.create({ searchTerm, user, bloodGroup, location });
    console.log("💾 Search history saved to MongoDB");
  } catch (err) {
    console.error("⚠️  MongoDB save failed:", err.message);
  }

  // 2. Append to Excel
  try {
    const workbook = await ensureWorkbook();
    let worksheet = workbook.getWorksheet("Search History");

    if (!worksheet) {
      worksheet = workbook.addWorksheet("Search History");
      worksheet.columns = [
        { header: "Date", key: "date", width: 25 },
        { header: "Blood Group", key: "bloodGroup", width: 15 },
        { header: "Location", key: "location", width: 25 },
        { header: "Search Term", key: "searchTerm", width: 30 },
        { header: "User", key: "user", width: 20 },
      ];
    }

    worksheet.addRow({
      date: new Date().toLocaleString(),
      bloodGroup: bloodGroup,
      location: location,
      searchTerm: searchTerm,
      user: user,
    });

    await workbook.xlsx.writeFile(EXCEL_FILE_PATH);
    console.log("📊 Search history saved to Excel:", EXCEL_FILE_PATH);
  } catch (err) {
    console.error("⚠️  Excel save failed:", err.message);
  }
}

// ===== Export the function as default (controllers call it as saveSearchHistory({...})) =====
module.exports = saveSearchHistory;

// ===== Also expose the Mongoose model for querying (used by exportcontroller.js) =====
module.exports.SearchHistory = SearchHistoryModel;
