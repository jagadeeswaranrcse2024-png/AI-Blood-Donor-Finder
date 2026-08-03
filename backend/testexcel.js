// ===== EXCEL TEST SCRIPT =====
// BloodFinder AI - Test the search history Excel save functionality
// @ts-nocheck

require("dotenv").config({ path: require("path").resolve(__dirname, ".env") });
const mongoose = require("mongoose");
const saveSearchHistory = require("./utils/searchHistory");

async function runTest() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("✅ MongoDB connected");

    // Test 1: Save a search history record (writes to BOTH MongoDB and Excel)
    await saveSearchHistory({
      searchTerm: "O+ blood in Chennai",
      user: "testuser@example.com",
      bloodGroup: "O+",
      location: "Chennai",
    });
    console.log("✅ Search history saved (MongoDB + Excel)");

    // Test 2: Save another record
    await saveSearchHistory({
      searchTerm: "AB- blood in Mumbai",
      user: "testuser2@example.com",
      bloodGroup: "AB-",
      location: "Mumbai",
    });
    console.log("✅ Second search history saved");

    console.log("🎉 All tests passed!");
    console.log("   → Excel file: utils/search_history.xlsx");
    console.log("   → MongoDB collection: searchhistories");

    process.exit(0);
  } catch (err) {
    console.error("❌ Test failed:", err);
    process.exit(1);
  }
}

runTest();
