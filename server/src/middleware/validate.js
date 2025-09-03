function validateCustomer(req, res, next) {
  const { first_name, last_name, phone_number, pincode } = req.body;
  if (!first_name || !last_name) {
    return res.status(400).json({ error: 'first_name and last_name are required' });
  }
  if (!phone_number) {
    return res.status(400).json({ error: 'phone_number is required' });
  }
  next();
}

function validateAddress(req, res, next) {
  const { address_line, city, state, pincode } = req.body;
  if (!address_line || !city || !state || !pincode) {
    return res.status(400).json({ error: 'address_line, city, state, pincode are required' });
  }
  next();
}

module.exports = { validateCustomer, validateAddress };
