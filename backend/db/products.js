const sqlite3 = require('sqlite3');

const productsDb = new sqlite3.Database('./data/products.db');

const dbCreateCategories = () => {
    return new Promise((resolve, reject) => {
        productsDb.run(
            `CREATE TABLE IF NOT EXISTS categories (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name VARCHAR NOT NULL COLLATE NOCASE UNIQUE CHECK (TRIM(name) <> '')
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateProducts = () => {
    return new Promise((resolve, reject) => {
        productsDb.run(
            `CREATE TABLE IF NOT EXISTS products (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL COLLATE NOCASE UNIQUE CHECK (TRIM(name) <> ''),
                category_id INTEGER NOT NULL CHECK (category_id > 0),
                unit_price DECIMAL(19, 4) NOT NULL CHECK (unit_price >= 0),
                unit_cost DECIMAL(19, 4) NOT NULL CHECK (unit_cost >= 0),
                perishable INTEGER NOT NULL CHECK (perishable IN (0, 1)),
                shelf_life INTEGER,
                active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),

                CHECK (
                    (perishable = 1 AND shelf_life IS NOT NULL AND shelf_life > 0)
                    OR
                    (perishable = 0 AND shelf_life IS NULL)
                )
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

module.exports = {
    productsDb,
    dbCreateCategories,
    dbCreateProducts
};
