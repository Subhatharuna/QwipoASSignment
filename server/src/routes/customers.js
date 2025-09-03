const express = require("express");
const { validateCustomer } = require("../middleware/validate");
const CustomerModel = require("../models/customerModel");

const router = express.Router();

// ✅ Create new customer
router.post("/", validateCustomer, (req, res, next) => {
  CustomerModel.create(req.body, (err, customer) => {
    if (err) return next(err);
    res.status(201).json({ message: "Customer created", customer });
  });
});

// ✅ Get all customers
router.get("/", (req, res, next) => {
  CustomerModel.getAll((err, customers) => {
    if (err) return next(err);
    res.json(customers);
  });
});

// ✅ Get single customer
router.get("/:id", (req, res, next) => {
  CustomerModel.getById(req.params.id, (err, customer) => {
    if (err) return next(err);
    if (!customer) return res.status(404).json({ error: "Customer not found" });
    res.json(customer);
  });
});

// ✅ Update customer
router.put("/:id", validateCustomer, (req, res, next) => {
  CustomerModel.update(req.params.id, req.body, (err, customer) => {
    if (err) return next(err);
    res.json({ message: "Customer updated", customer });
  });
});

// ✅ Delete customer
router.delete("/:id", (req, res, next) => {
  CustomerModel.delete(req.params.id, (err) => {
    if (err) return next(err);
    res.json({ message: "Customer deleted" });
  });
});

module.exports = router;
