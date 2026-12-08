const sqlite3 = require('sqlite3');

const customerDb = new sqlite3.Database('./data/customers.db');

const dbCreateCustomers = () => {
    return new Promise((resolve, reject) => {
        customerDb.run(
            `CREATE TABLE IF NOT EXISTS customers (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                type TEXT NOT NULL CHECK (TRIM(type) <> ''),
                shopping_mission TEXT NOT NULL CHECK (TRIM(shopping_mission) <> ''),
                active_period TEXT NOT NULL CHECK (TRIM(active_period) <> ''),
                preferred_category INTEGER NOT NULL CHECK (preferred_category > 0),
                active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

module.exports = {
    customerDb,
    dbCreateCustomers
};