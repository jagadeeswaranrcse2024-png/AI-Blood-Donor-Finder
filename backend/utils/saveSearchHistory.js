const ExcelJS = require("exceljs");

async function saveHistory() {
  const workbook = new ExcelJS.Workbook();

  const filePath = "search_history.xlsx";

  try {
    await workbook.xlsx.readFile(filePath);
  } catch {
    const sheet = workbook.addWorksheet("Search History");

    sheet.columns = [
      { header: "Date", key: "date", width: 20 },
      { header: "Blood Group", key: "blood", width: 15 },
      { header: "Location", key: "location", width: 20 },
    ];
  }

  const worksheet = workbook.getWorksheet("Search History");

  worksheet.addRow({
    date: new Date().toLocaleString(),
    blood: "O+",
    location: "Chennai",
  });

  await workbook.xlsx.writeFile(filePath);

  console.log("History saved!");
}

saveHistory();
