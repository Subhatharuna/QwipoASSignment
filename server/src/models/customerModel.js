const db = require("../db");

const CustomerModel = {
  // ✅ Get all customers with addresses
  getAll: (callback) => {
    db.all("SELECT * FROM customers", [], (err, customers) => {
      if (err) return callback(err);

      if (customers.length === 0) return callback(null, []);

      const customerIds = customers.map((c) => c.id);

      db.all(
        `SELECT * FROM addresses WHERE customer_id IN (${customerIds.join(",")})`,
        [],
        (err2, addresses) => {
          if (err2) return callback(err2);

          const customersWithAddresses = customers.map((c) => ({
            ...c,
            addresses: addresses.filter((a) => a.customer_id === c.id),
          }));

          callback(null, customersWithAddresses);
        }
      );
    });
  },

  // ✅ Get single customer with addresses
  getById: (id, callback) => {
    db.get("SELECT * FROM customers WHERE id = ?", [id], (err, customer) => {
      if (err) return callback(err);
      if (!customer) return callback(null, null);

      db.all(
        "SELECT * FROM addresses WHERE customer_id = ?",
        [id],
        (err2, addresses) => {
          if (err2) return callback(err2);
          customer.addresses = addresses;
          callback(null, customer);
        }
      );
    });
  },

  // ✅ Create customer with addresses
  create: (customer, callback) => {
    const {
      first_name,
      last_name,
      phone_number,
      email,
      account_type = "standard",
      addresses = [],
    } = customer;

    db.run(
      `INSERT INTO customers (first_name, last_name, phone_number, email, account_type) 
       VALUES (?, ?, ?, ?, ?)`,
      [first_name, last_name, phone_number, email || null, account_type],
      function (err) {
        if (err) return callback(err);

        const customerId = this.lastID;

        if (addresses.length === 0) {
          return CustomerModel.getById(customerId, callback);
        }

        const stmt = db.prepare(
          `INSERT INTO addresses (customer_id, address_line, city, state, pincode, is_primary) 
           VALUES (?, ?, ?, ?, ?, ?)`
        );

        addresses.forEach((addr, index) => {
          stmt.run([
            customerId,
            addr.address_line,
            addr.city,
            addr.state,
            addr.pincode,
            addr.is_primary || (index === 0 ? 1 : 0),
          ]);
        });

        stmt.finalize(() => {
          CustomerModel.getById(customerId, callback);
        });
      }
    );
  },

  // ✅ Update customer with addresses (replaces old ones)
  update: (id, customer, callback) => {
    const {
      first_name,
      last_name,
      phone_number,
      email,
      account_type = "standard",
      addresses = [],
    } = customer;

    db.run(
      `UPDATE customers 
       SET first_name=?, last_name=?, phone_number=?, email=?, account_type=? 
       WHERE id=?`,
      [first_name, last_name, phone_number, email || null, account_type, id],
      (err) => {
        if (err) return callback(err);

        // clear old addresses
        db.run("DELETE FROM addresses WHERE customer_id=?", [id], (err2) => {
          if (err2) return callback(err2);

          if (addresses.length === 0) {
            return CustomerModel.getById(id, callback);
          }

          const stmt = db.prepare(
            `INSERT INTO addresses (customer_id, address_line, city, state, pincode, is_primary) 
             VALUES (?, ?, ?, ?, ?, ?)`
          );

          addresses.forEach((addr, index) => {
           stmt.run([
            customerId,
            addr.address_line || addr.address,   // accept either
            addr.city,
            addr.state,
            addr.pincode,
            addr.is_primary || (index === 0 ? 1 : 0),
           ]);
          });


          stmt.finalize(() => {
            CustomerModel.getById(id, callback);
          });
        });
      }
    );
  },

  // ✅ Delete customer (addresses cascade if FK constraint is set)
  delete: (id, callback) => {
    db.run("DELETE FROM customers WHERE id=?", [id], callback);
  },
};

module.exports = CustomerModel;
