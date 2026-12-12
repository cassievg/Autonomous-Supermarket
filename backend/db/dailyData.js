const sqlite3 = require('sqlite3');

const dailiesDb = new sqlite3.Database('./data/dailies.db');

const dbCreateDays = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS days (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id INTEGER NOT NULL CHECK (run_id > 0),
                day_num INTEGER NOT NULL CHECK (day_num >= 0),
                day_name TEXT NOT NULL CHECK (TRIM(day_name) <> ''),
                total_customers_visits INTEGER NOT NULL CHECK (total_customers_visits >= 0),
                units_sold INTEGER NOT NULL CHECK (units_sold >= 0),
                total_transactions INTEGER NOT NULL CHECK (total_transactions >= 0),
                total_sales DECIMAL(19, 4) NOT NULL CHECK (total_sales >= 0),
                cogs DECIMAL(19, 4) NOT NULL CHECK (cogs >= 0),
                gross_profit DECIMAL(19, 4) NOT NULL,
                write_off DECIMAL(19, 4) NOT NULL CHECK (write_off >= 0),
                closing_cash DECIMAL(19, 4) NOT NULL,
                closing_inv_val DECIMAL(19, 4) NOT NULL CHECK (closing_inv_val >= 0),

                UNIQUE(run_id, day_num)
            )`,
            (err) => { err ? reject(err) : resolve() }
        ) 
    });
};

const dbCreateInvMovements = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS invMovements (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                day_id INTEGER NOT NULL CHECK (day_id > 0),
                timestamp TEXT NOT NULL CHECK (TRIM(timestamp) <> ''),
                product_id INTEGER NOT NULL CHECK (product_id > 0),
                lot_id INTEGER NOT NULL CHECK (lot_id > 0),
                movement_type TEXT NOT NULL CHECK (TRIM(movement_type) <> ''),
                qty_change INTEGER NOT NULL CHECK (qty_change <> 0)
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateInvSnapshots = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS invSnapshots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                day_id INTEGER NOT NULL CHECK (day_id > 0),
                product_id INTEGER NOT NULL CHECK (product_id > 0),
                closing_qty INTEGER NOT NULL CHECK (closing_qty >= 0),
                closing_val DECIMAL(19, 4) NOT NULL CHECK (closing_val >= 0),
                units_sold_today INTEGER NOT NULL CHECK (units_sold_today >= 0),

                UNIQUE(day_id, product_id)
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateInvLots = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS invLots (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id INTEGER NOT NULL CHECK (run_id > 0),
                product_id INTEGER NOT NULL CHECK (product_id > 0),
                received_day_id INTEGER NOT NULL CHECK (received_day_id > 0),
                expiry_day_num INTEGER CHECK (
                    expiry_day_num IS NULL OR expiry_day_num > 0
                ),
                qty_received INTEGER NOT NULL CHECK (qty_received > 0),
                remaining_qty INTEGER NOT NULL CHECK (
                    remaining_qty >= 0 AND remaining_qty <= qty_received
                )
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateTxItems = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS txItems (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                tx_id INTEGER NOT NULL CHECK (tx_id > 0),
                lot_id INTEGER NOT NULL CHECK (lot_id > 0),
                product_id INTEGER NOT NULL CHECK (product_id > 0),
                qty INTEGER NOT NULL CHECK (qty > 0),
                unit_price DECIMAL(19, 4) NOT NULL CHECK (unit_price >= 0),
                unit_cost DECIMAL(19, 4) NOT NULL CHECK (unit_cost >= 0),
                line_price DECIMAL(19, 4) NOT NULL CHECK (line_price >= 0),
                line_cogs DECIMAL(19, 4) NOT NULL CHECK (line_cogs >= 0)
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateTx = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS tx (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                day_id INTEGER NOT NULL CHECK (day_id > 0),
                timestamp TEXT NOT NULL CHECK (TRIM(timestamp) <> ''),
                customer_id INTEGER NOT NULL CHECK (customer_id > 0),
                total_price DECIMAL(19, 4) NOT NULL CHECK (total_price >= 0),
                total_cogs DECIMAL(19, 4) NOT NULL CHECK (total_cogs >= 0)
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    }); 
};

const dbCreateReplenishes = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS replenishes (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                product_id INTEGER NOT NULL CHECK (product_id > 0),
                order_day_id INTEGER NOT NULL CHECK (order_day_id > 0),
                expected_delivery_day_num INTEGER NOT NULL CHECK (expected_delivery_day_num > 0),
                actual_delivery_day_id INTEGER CHECK (
                    actual_delivery_day_id IS NULL OR actual_delivery_day_id > 0
                ),
                total_cost DECIMAL(19, 4) NOT NULL CHECK (total_cost >= 0),
                qty_ordered INTEGER NOT NULL CHECK (qty_ordered > 0),
                reason TEXT NOT NULL CHECK (TRIM(reason) <> ''),
                status TEXT NOT NULL CHECK (TRIM(status) <> '')
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateBrainEvents = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS brainEvents (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                day_id INTEGER NOT NULL CHECK (day_id > 0),
                timestamp TEXT NOT NULL CHECK (TRIM(timestamp) <> ''),
                product_id INTEGER CHECK (product_id IS NULL OR product_id > 0),
                event TEXT NOT NULL CHECK (TRIM(event) <> ''),
                action TEXT NOT NULL CHECK (TRIM(action) <> ''),
                outcome_message TEXT NOT NULL CHECK (TRIM(outcome_message) <> '')
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

const dbCreateUnmetDemand = () => {
    return new Promise((resolve, reject) => {
        dailiesDb.run(
            `CREATE TABLE IF NOT EXISTS unmetDemand (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                day_id INTEGER NOT NULL CHECK (day_id > 0),
                customer_id INTEGER NOT NULL CHECK (customer_id > 0),
                product_id INTEGER NOT NULL CHECK (product_id > 0),
                requested_qty INTEGER NOT NULL CHECK (requested_qty > 0),
                allocated_qty INTEGER NOT NULL CHECK (allocated_qty >= 0),
                unfulfilled_qty INTEGER NOT NULL CHECK (unfulfilled_qty > 0)
            )`,
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

module.exports = {
    dailiesDb,
    dbCreateDays,
    dbCreateInvMovements,
    dbCreateInvSnapshots,
    dbCreateInvLots,
    dbCreateTx,
    dbCreateTxItems,
    dbCreateReplenishes,
    dbCreateBrainEvents,
    dbCreateUnmetDemand
};
