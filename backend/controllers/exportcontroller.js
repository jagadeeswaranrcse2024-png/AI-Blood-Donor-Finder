// ===== EXPORT CONTROLLER =====
// BloodFinder AI - Excel Export & Import Controller
// @ts-nocheck
const ExcelJS = require("exceljs");
const User = require("../models/User");
const saveSearchHistory = require("../utils/searchHistory");
const SearchHistory = saveSearchHistory.SearchHistory;

// ===== EXPORT: Search History → Excel =====
// @route GET /api/export/search-history
exports.exportSearchHistory = async (req, res, next) => {
  try {
    const { limit = 1000 } = req.query;

    const records = await SearchHistory.find()
      .sort("-createdAt")
      .limit(parseInt(limit));

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Search History");

    worksheet.columns = [
      { header: "Date", key: "date", width: 25 },
      { header: "Blood Group", key: "bloodGroup", width: 15 },
      { header: "Location", key: "location", width: 25 },
      { header: "Search Term", key: "searchTerm", width: 30 },
      { header: "User", key: "user", width: 20 },
    ];

    records.forEach((record) => {
      worksheet.addRow({
        date: record.createdAt
          ? new Date(record.createdAt).toLocaleString()
          : new Date().toLocaleString(),
        bloodGroup: record.bloodGroup || "Unknown",
        location: record.location || "Unknown",
        searchTerm: record.searchTerm || "",
        user: record.user || "Guest",
      });
    });

    // Style the header row
    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).alignment = { vertical: "middle", horizontal: "center" };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="search_history_${new Date().toISOString().split("T")[0]}.xlsx"`,
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};

// ===== EXPORT: Donors → Excel =====
// @route GET /api/export/donors
exports.exportDonors = async (req, res, next) => {
  try {
    const userQuery = req.user && req.user.role === "admin"
      ? User.find({ role: "donor" })
      : User.find({ role: "donor", isAvailable: true, isVerified: true });

    const donors = await userQuery.select(
      "firstName lastName email phone bloodGroup dateOfBirth address isAvailable totalDonations lastDonation isVerified createdAt role",
    );

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Donors");

    worksheet.columns = [
      { header: "First Name", key: "firstName", width: 20 },
      { header: "Last Name", key: "lastName", width: 20 },
      { header: "Email", key: "email", width: 30 },
      { header: "Phone", key: "phone", width: 20 },
      { header: "Blood Group", key: "bloodGroup", width: 15 },
      { header: "Date of Birth", key: "dateOfBirth", width: 15 },
      { header: "City", key: "city", width: 20 },
      { header: "State", key: "state", width: 20 },
      { header: "Pincode", key: "pincode", width: 15 },
      { header: "Available", key: "isAvailable", width: 12 },
      { header: "Total Donations", key: "totalDonations", width: 18 },
      { header: "Last Donation", key: "lastDonation", width: 20 },
      { header: "Verified", key: "isVerified", width: 12 },
      { header: "Registration Date", key: "createdAt", width: 20 },
    ];

    donors.forEach((donor) => {
      worksheet.addRow({
        firstName: donor.firstName || "",
        lastName: donor.lastName || "",
        email: donor.email || "",
        phone: donor.phone || "",
        bloodGroup: donor.bloodGroup || "",
        dateOfBirth: donor.dateOfBirth
          ? new Date(donor.dateOfBirth).toLocaleDateString()
          : "",
        city: donor.address?.city || "",
        state: donor.address?.state || "",
        pincode: donor.address?.pincode || "",
        isAvailable: donor.isAvailable ? "Yes" : "No",
        totalDonations: donor.totalDonations || 0,
        lastDonation: donor.lastDonation
          ? new Date(donor.lastDonation).toLocaleDateString()
          : "Never",
        isVerified: donor.isVerified ? "Yes" : "No",
        createdAt: donor.createdAt
          ? new Date(donor.createdAt).toLocaleDateString()
          : "",
      });
    });

    worksheet.getRow(1).font = { bold: true };
    worksheet.getRow(1).alignment = { vertical: "middle", horizontal: "center" };

    res.setHeader(
      "Content-Type",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    );
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="donors_${new Date().toISOString().split("T")[0]}.xlsx"`,
    );

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    next(error);
  }
};

// ===== IMPORT: Donors from Excel → MongoDB =====
// @route POST /api/export/import-donors
// Accepts base64-encoded .xlsx file in request body:
//   { fileName: "donors.xlsx", data: "<base64-string>" }
exports.importDonors = async (req, res, next) => {
  try {
    const { fileName, data } = req.body;

    if (!data) {
      return res.status(400).json({
        success: false,
        message: "Excel file data is required (send as base64 string in 'data' field)",
      });
    }

    // Decode base64 to buffer
    const buffer = Buffer.from(data, "base64");

    const workbook = new ExcelJS.Workbook();
    await workbook.xlsx.load(buffer);

    const worksheet = workbook.getWorksheet("Donors") || workbook.worksheets[0];
    if (!worksheet) {
      return res.status(400).json({
        success: false,
        message: "No worksheet found in the uploaded file",
      });
    }

    // Read header row to map columns
    const headers = [];
    worksheet.getRow(1).eachCell((cell) => {
      headers[cell.col] = cell.value;
    });

    const results = {
      imported: 0,
      skipped: 0,
      errors: [],
    };

    // Iterate data rows (skip header at row 1)
    worksheet.eachRow((row, rowNumber) => {
      if (rowNumber === 1) return; // skip headers

      const rowData = {};
      row.eachCell((cell) => {
        const header = headers[cell.col];
        if (header) {
          rowData[header] = cell.value;
        }
      });

      // Skip empty rows
      if (!rowData["First Name"] && !rowData["Email"]) return;

      // Check if donor already exists (by email or phone)
      User.findOne({
        $or: [{ email: rowData["Email"] }, { phone: rowData["Phone"] }],
      })
        .then((existing) => {
          if (existing) {
            results.skipped++;
            return;
          }

          // Map Excel columns to User schema fields
          const donor = new User({
            firstName: rowData["First Name"] || "Unknown",
            lastName: rowData["Last Name"] || "",
            email: rowData["Email"],
            phone: rowData["Phone"] || "",
            password: "tempPassword123", // Will need password reset
            bloodGroup: rowData["Blood Group"] || undefined,
            dateOfBirth: rowData["Date of Birth"]
              ? new Date(rowData["Date of Birth"])
              : undefined,
            address: {
              city: rowData["City"] || "",
              state: rowData["State"] || "",
              pincode: rowData["Pincode"] || "",
              country: "India",
            },
            role: "donor",
            isAvailable: String(rowData["Available"]).toLowerCase() === "yes",
            isVerified: String(rowData["Verified"]).toLowerCase() === "yes",
            totalDonations: parseInt(rowData["Total Donations"]) || 0,
            lastDonation: rowData["Last Donation"]
              ? new Date(rowData["Last Donation"])
              : undefined,
          });

          donor
            .save()
            .then(() => {
              results.imported++;
            })
            .catch((err) => {
              results.errors.push({
                row: rowNumber,
                error: err.message,
              });
            });
        })
        .catch((err) => {
          results.errors.push({
            row: rowNumber,
            error: err.message,
          });
        });
    });

    // Wait for all async operations to complete
    // Since eachRow is synchronous but find/save is async,
    // we need to wait a bit for all operations
    await new Promise((resolve) => setTimeout(resolve, 2000));

    res.status(200).json({
      success: true,
      message: `Import complete: ${results.imported} imported, ${results.skipped} skipped`,
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = exports;
