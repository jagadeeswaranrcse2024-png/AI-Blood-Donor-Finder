require("dotenv").config();
const mongoose = require("mongoose");

console.log("URI loaded:", !!process.env.MONGODB_URI);

mongoose
  .connect(process.env.MONGODB_URI)
  .then(() => {
    console.log("✅ MongoDB Connected");
    process.exit(0);
  })
  .catch((err) => {
    console.error("❌ MongoDB Error");
    console.error(err);
    process.exit(1);
  });
