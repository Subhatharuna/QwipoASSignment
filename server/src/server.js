const express = require("express");
const cors = require("cors");
const bodyParser = require("body-parser");
const logger = require('./logger');
const { notFound, errorHandler } = require('./middleware/error');


const customersRouter = require('./routes/customers');
const addressesRouter = require('./routes/addresses');
require('./db');

const app = express();
const PORT = 5000;


// Middleware
app.use(cors({
  origin: "http://localhost:3000",   // allow React frontend
  methods: ["GET", "POST", "PUT", "DELETE"],
  credentials: true
}));
app.use(bodyParser.json());
app.use(logger);

app.get("/",(req,res)=>{
  res.send("Backend is Running")
})

// Routes
app.use("/api/customers", customersRouter);
app.use('/api/addresses', addressesRouter);
app.use('/api/customers/:customerId/addresses', (req, res, next) => {
  addressesRouter(req, res, next);
});

app.use(notFound);
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`✅ Server running on http://localhost:${PORT}`);
});
