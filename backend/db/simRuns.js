const sqlite3 = require('sqlite3');

const runsDb = new sqlite3.Database('./data/runs.db');

const dbCreateRunProducts = () => {
    return new Promise((resolve, reject) => {
        runsDb.run(
            `CREATE TABLE IF NOT EXISTS runProducts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id INTEGER NOT NULL CHECK (run_id > 0),
                category_name VARCHAR NOT NULL COLLATE NOCASE CHECK (TRIM(category_name) <> ''),
                product_id INTEGER NOT NULL CHECK (product_id > 0),
                name TEXT NOT NULL CHECK (TRIM(name) <> ''),
                category_id INTEGER NOT NULL CHECK (category_id > 0),
                unit_price DECIMAL(19, 4) NOT NULL CHECK (unit_price >= 0),
                unit_cost DECIMAL(19, 4) NOT NULL CHECK (unit_cost >= 0),
                perishable INTEGER NOT NULL CHECK (perishable IN (0, 1)),
                shelf_life INTEGER,

                UNIQUE(run_id, product_id),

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

const dbCreateRunCusts = () => {
    return new Promise((resolve, reject) => {
        runsDb.run(
            `CREATE TABLE IF NOT EXISTS runCusts (
                id INTEGER PRIMARY KEY AUTOINCREMENT, 
                run_id INTEGER NOT NULL CHECK (run_id > 0),
                customer_id INTEGER NOT NULL CHECK (customer_id > 0),
                type TEXT NOT NULL CHECK (TRIM(type) <> ''),
                shopping_mission TEXT NOT NULL CHECK (TRIM(shopping_mission) <> ''),
                active_period TEXT NOT NULL CHECK (TRIM(active_period) <> ''),
                preferred_category_name VARCHAR COLLATE NOCASE
                CHECK (
                    preferred_category_name IS NULL
                    OR TRIM(preferred_category_name) <> ''
                ),

                UNIQUE(run_id, customer_id)
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    }); 
};

const dbCreateRunBrainRules = () => {
    return new Promise((resolve, reject) => {
        runsDb.run(
            `CREATE TABLE IF NOT EXISTS runBrainRules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id INTEGER NOT NULL CHECK (run_id > 0),
                brain_rule_id INTEGER NOT NULL CHECK (brain_rule_id > 0),
                min_stock INTEGER NOT NULL CHECK (min_stock >= 0),
                target_stock INTEGER NOT NULL CHECK (target_stock >= 0),
                close_to_expiry INTEGER NOT NULL CHECK (close_to_expiry >= 0),
                slow_mover_days INTEGER NOT NULL DEFAULT 7 CHECK (slow_mover_days > 0),
                slow_mover_cover INTEGER NOT NULL DEFAULT 14 CHECK (slow_mover_cover > 0),
                
                UNIQUE(run_id)
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateRuns = () => {
    return new Promise((resolve, reject) => {
        runsDb.run(
            `CREATE TABLE IF NOT EXISTS runs (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                duration INTEGER NOT NULL DEFAULT 60 CHECK (duration = 60),
                opening_inventory_budget DECIMAL(19, 4) NOT NULL DEFAULT 40000
                    CHECK (opening_inventory_budget = 40000),
                opening_operating_cash DECIMAL(19, 4) NOT NULL DEFAULT 15000
                    CHECK (opening_operating_cash = 15000),
                status TEXT NOT NULL CHECK (
                    status IN ('INITIALIZING', 'READY', 'RUNNING', 'COMPLETED', 'FAILED')
                )
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

module.exports = {
    runsDb,
    dbCreateRunProducts,
    dbCreateRunCusts,
    dbCreateRunBrainRules,
    dbCreateRuns
};