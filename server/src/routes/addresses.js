const express = require('express');
const db = require('../db');
const { validateAddress } = require('../middleware/validate');

const router = express.Router({ mergeParams: true });

/**
 * Routes:
 * - GET /addresses?customerId=123  (global access)
 * - GET /customers/:customerId/addresses
 * - POST /customers/:customerId/addresses
 * - PUT /addresses/:addressId
 * - DELETE /addresses/:addressId
 */

// Global list with optional filters
router.get('/', (req, res, next) => {
  try {
    const { customerId, city, state, pincode, multi } = req.query;
    const where = [];
    const params = [];

    if (customerId) { where.push('customer_id = ?'); params.push(customerId); }
    if (city) { where.push('city LIKE ?'); params.push(`%${city}%`); }
    if (state) { where.push('state LIKE ?'); params.push(`%${state}%`); }
    if (pincode) { where.push('pincode LIKE ?'); params.push(`%${pincode}%`); }

    let sql = 'SELECT * FROM addresses';
    if (where.length) sql += ' WHERE ' + where.join(' AND ');
    sql += ' ORDER BY is_primary DESC, id ASC';

    db.all(sql, params, (err, rows) => {
      if (err) return next(err);

      if (multi === 'true') {
        // Only addresses where customer has more than 1 address
        const filtered = rows.filter(r => {
          const count = db.prepare('SELECT COUNT(*) as c FROM addresses WHERE customer_id = ?').get(r.customer_id).c;
          return count > 1;
        });
        return res.json(filtered);
      }

      res.json(rows);
    });
  } catch (e) { next(e); }
});

// List addresses for a customer (mounted under /customers/:customerId/addresses)
router.get('/:customerId', (req, res, next) => {
  const customerId = req.params.customerId;
  db.all('SELECT * FROM addresses WHERE customer_id = ? ORDER BY is_primary DESC, id ASC', [customerId], (err, rows) => {
    if (err) return next(err);
    res.json(rows);
  });
});

// Add address for a customer (route when mounted under /customers/:customerId/addresses)
router.post('/:customerId', validateAddress, (req, res, next) => {
  try {
    const customerId = Number(req.params.customerId);
    const { address_line, city, state, pincode, is_primary } = req.body;

    db.get('SELECT * FROM customers WHERE id = ?', [customerId], (err, customer) => {
      if (err) return next(err);
      if (!customer) return res.status(404).json({ error: 'Customer not found' });

      db.serialize(() => {
        if (is_primary) {
          db.run('UPDATE addresses SET is_primary = 0 WHERE customer_id = ?', [customerId]);
        }

        const stmt = db.prepare('INSERT INTO addresses (customer_id, address_line, city, state, pincode, is_primary) VALUES (?, ?, ?, ?, ?, ?)');
        stmt.run(customerId, address_line, city, state, pincode, is_primary ? 1 : 0, function (err2) {
          if (err2) return next(err2);
          db.get('SELECT * FROM addresses WHERE id = ?', [this.lastID], (err3, row) => {
            if (err3) return next(err3);
            res.status(201).json({ message: 'Address added', address: row });
          });
        });
        stmt.finalize();
      });
    });
  } catch (e) { next(e); }
});

// Update address by id (route: PUT /addresses/:addressId)
router.put('/:addressId', (req, res, next) => {
  try {
    const addressId = Number(req.params.addressId);
    const { address_line, city, state, pincode, is_primary } = req.body;

    db.get('SELECT * FROM addresses WHERE id = ?', [addressId], (err, existing) => {
      if (err) return next(err);
      if (!existing) return res.status(404).json({ error: 'Address not found' });

      db.serialize(() => {
        if (is_primary) {
          db.run('UPDATE addresses SET is_primary = 0 WHERE customer_id = ?', [existing.customer_id]);
        }

        db.run(
          'UPDATE addresses SET address_line = ?, city = ?, state = ?, pincode = ?, is_primary = ? WHERE id = ?',
          [address_line || existing.address_line, city || existing.city, state || existing.state, pincode || existing.pincode, is_primary ? 1 : 0, addressId],
          function (err2) {
            if (err2) return next(err2);
            db.get('SELECT * FROM addresses WHERE id = ?', [addressId], (err3, row) => {
              if (err3) return next(err3);
              res.json({ message: 'Address updated', address: row });
            });
          }
        );
      });
    });
  } catch (e) { next(e); }
});

// Delete address by id
router.delete('/:addressId', (req, res, next) => {
  try {
    const addressId = Number(req.params.addressId);
    db.run('DELETE FROM addresses WHERE id = ?', [addressId], function (err) {
      if (err) return next(err);
      res.json({ message: 'Address deleted' });
    });
  } catch (e) { next(e); }
});

module.exports = router;
