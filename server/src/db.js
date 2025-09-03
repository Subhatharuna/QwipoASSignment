const path = require("path");
const sqlite3 = require("sqlite3").verbose();

const dbPath =  path.resolve(__dirname, "database.sqlite3");

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error("❌ Error opening database:", err.message);
    process.exit(1);
  } else {
    console.log("✅ Connected to SQLite database", dbPath);

    // Create Customer Table
    
   
  }
});

db.serialize(() => {
  db.run('PRAGMA foreign_keys = ON;');

   db.run(`
      CREATE TABLE IF NOT EXISTS customers (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      first_name TEXT NOT NULL,
      last_name TEXT NOT NULL,
      phone_number TEXT NOT NULL,
      email TEXT UNIQUE,
      account_type TEXT DEFAULT 'standard',
      only_one_address INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
    `);

    // Create Address Table
    db.run(`
      CREATE TABLE IF NOT EXISTS addresses (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      customer_id INTEGER NOT NULL,
      address_line TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      pincode TEXT NOT NULL,
      is_primary INTEGER DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now')),
      FOREIGN KEY(customer_id) REFERENCES customers(id) ON DELETE CASCADE
    );`
      )

      db.run(`CREATE INDEX IF NOT EXISTS idx_addresses_customer ON addresses(customer_id);`);
      db.run(`CREATE INDEX IF NOT EXISTS idx_addresses_city_state_pin ON addresses(city, state, pincode);`);

    

})  

module.exports = db;
