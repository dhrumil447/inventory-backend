const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

// middlewares
app.use(cors());
app.use(express.json());

// test route
app.get("/", (req, res) => {
  res.send("API running");
});

// start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log("Server running on port", PORT);
});

// routes
const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const stockEntryRoutes = require('./routes/stockEntries');
const invoiceRoutes = require('./routes/invoices');
const invoicePdfRoutes = require('./routes/invoicePdf');

app.use(authRoutes);
app.use(productRoutes);
app.use(stockEntryRoutes);
app.use(invoiceRoutes);
app.use(invoicePdfRoutes);
