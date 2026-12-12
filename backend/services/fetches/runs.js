
const { productsDb } = require('../../db/products');
const { customerDb } = require('../../db/customers');
const { brainDb } = require('../../db/brain');
const { dailiesDb } = require('../../db/dailyData');
const { runsDb } = require('../../db/simRuns');

const { dbGet, dbAll, dbRun, existsInDb } = require('../../db/dbHandler');

const {
    OPENING_INVENTORY_BUDGET,
    OPENING_OPERATING_CASH,
    STATUSES
} = require('../../services/variables/variables');

const getSetupOptions = async () => {
    const [
        categories,
        products,
        customers,
        brainRules
    ] = await Promise.all([
        dbAll(productsDb, `SELECT * FROM categories`, []),
        dbAll(productsDb, `SELECT * FROM products WHERE active = 1`, []),
        dbAll(customerDb, `SELECT * FROM customers WHERE active = 1`, []),
        dbAll(brainDb, `SELECT * FROM brainRules WHERE active = 1`, [])
    ]);

    return {
        categories,
        products,
        customers,
        brain_rules: brainRules
    };
};

const getRuns = async () => {
    return await dbAll(
        runsDb,
        `SELECT * FROM runs ORDER BY id DESC`,
        []
    );
};

const getRunById = async (id) => {
    return await dbGet(
        runsDb,
        `SELECT * FROM runs WHERE id = ?`,
        [id]
    );
};

const runExists = async (id) => {
    const run = await getRunById(id);
    return !!run;
};

const runWritable = async (id) => {
    return await existsInDb(
        runsDb,
        `SELECT id FROM runs
        WHERE id = ? AND status IN ('READY', 'RUNNING')`,
        [id]
    );
};

const getRunProducts = async (runId) => {
    return await dbAll(
        runsDb,
        `SELECT * FROM runProducts WHERE run_id = ?`,
        [runId]
    );
};

const getRunProductById = async (runId, productId) => {
    return await dbGet(
        runsDb,
        `SELECT * FROM runProducts WHERE run_id = ? AND product_id = ?`,
        [runId, productId]
    );
};

const getRunCustomers = async (runId) => {
    return await dbAll(
        runsDb,
        `SELECT * FROM runCusts WHERE run_id = ?`,
        [runId]
    );
};

const getRunBrainRules = async (runId) => {
    return await dbGet(
        runsDb,
        `SELECT * FROM runBrainRules WHERE run_id = ?`,
        [runId]
    );
};

const createRunCategory = async (name) => {
    return await dbRun(
        productsDb,
        `INSERT INTO categories (name) VALUES (?)`,
        [name.trim()]
    );
};

const createRunProduct = async (details) => {
    return await dbRun(
        productsDb,
        `INSERT INTO products (
            name,
            category_id,
            unit_price,
            unit_cost,
            perishable,
            shelf_life
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            details.name.trim(),
            details.category_id,
            details.unit_price,
            details.unit_cost,
            details.perishable,
            details.shelf_life ?? null
        ]
    );
};

const createRunBrainRule = async (details) => {
    return await dbRun(
        brainDb,
        `INSERT INTO brainRules (
            min_stock,
            close_to_expiry,
            target_stock,
            slow_mover_days,
            slow_mover_cover
        ) VALUES (?, ?, ?, ?, ?)`,
        [
            details.min_stock,
            details.close_to_expiry,
            details.target_stock,
            details.slow_mover_days,
            details.slow_mover_cover
        ]
    );
};

const createRun = async (details) => {
    return await dbRun(
        runsDb,
        `INSERT INTO runs (
            duration,
            opening_inventory_budget,
            opening_operating_cash,
            status
        ) VALUES (?, ?, ?, ?)`,
        [
            details.duration,
            details.opening_inventory_budget,
            details.opening_operating_cash,
            STATUSES.INITIALIZING
        ]
    );
};

const createRunProductSnapshot = async (runId, product) => {
    return await dbRun(
        runsDb,
        `INSERT INTO runProducts (
            run_id,
            category_name,
            product_id,
            name,
            category_id,
            unit_price,
            unit_cost,
            perishable,
            shelf_life
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            runId,
            product.category_name,
            product.id,
            product.name,
            product.category_id,
            product.unit_price,
            product.unit_cost,
            product.perishable,
            product.shelf_life
        ]
    );
};

const createRunCustomerSnapshot = async (runId, customer) => {
    return await dbRun(
        runsDb,
        `INSERT INTO runCusts (
            run_id,
            customer_id,
            type,
            shopping_mission,
            active_period,
            preferred_category_name
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            runId,
            customer.id,
            customer.type,
            customer.shopping_mission,
            customer.active_period,
            customer.preferred_category_name
        ]
    );
};

const createRunBrainRuleSnapshot = async (runId, brainRule) => {
    return await dbRun(
        runsDb,
        `INSERT INTO runBrainRules (
            run_id,
            brain_rule_id,
            min_stock,
            target_stock,
            close_to_expiry,
            slow_mover_days,
            slow_mover_cover
        ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
            runId,
            brainRule.id,
            brainRule.min_stock,
            brainRule.target_stock,
            brainRule.close_to_expiry,
            brainRule.slow_mover_days,
            brainRule.slow_mover_cover
        ]
    );
};

const updRunStatus = async (id, status, expectedStatus = null) => {
    if (expectedStatus) {
        return await dbRun(
            runsDb,
            `UPDATE runs SET status = ?
            WHERE id = ? AND status = ?`,
            [status, id, expectedStatus]
        );
    };

    return await dbRun(
        runsDb,
        `UPDATE runs SET status = ? WHERE id = ?`,
        [status, id]
    );
};

const createInitialDay = async (details) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO days (
            run_id,
            day_num,
            day_name,
            total_customers_visits,
            units_sold,
            total_transactions,
            total_sales,
            cogs,
            gross_profit,
            write_off,
            closing_cash,
            closing_inv_val
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            details.run_id,
            0,
            'STARTING STATE',
            0,
            0,
            0,
            0,
            0,
            0,
            0,
            details.closing_cash,
            details.closing_inv_val
        ]
    );
};

const createInitialInvSnapshot = async (dayId, productId, qty, closingVal) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO invSnapshots (
            day_id,
            product_id,
            closing_qty,
            closing_val,
            units_sold_today
        ) VALUES (?, ?, ?, ?, ?)`,
        [
            dayId,
            productId,
            qty,
            closingVal,
            0
        ]
    );
};

const createInitialInvLot = async (details) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO invLots (
            run_id,
            product_id,
            received_day_id,
            expiry_day_num,
            qty_received,
            remaining_qty
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            details.run_id,
            details.product_id,
            details.received_day_id,
            details.expiry_day_num ?? null,
            details.qty_received,
            details.remaining_qty
        ]
    );
};

const initializeDayZero = async (runId, products, initialQtys) => {
    const lines = products.map(product => {
        const qty = initialQtys.get(product.id);

        if (!Number.isSafeInteger(qty) || qty < 0) {
            throw new Error(`Missing or invalid initial quantity for product ${product.id}`);
        };

        return {
            product,
            qty,
            value: product.unit_cost * qty
        };
    });

    const openingInvVal = lines.reduce((total, line) => total + line.value, 0);

    if (openingInvVal > OPENING_INVENTORY_BUDGET) {
        throw new Error('Opening inventory exceeds the A$40,000 budget.');
    };

    const dayResult = await createInitialDay({
        run_id: runId,
        closing_cash: OPENING_OPERATING_CASH,
        closing_inv_val: openingInvVal
    });

    const dayId = dayResult.id;

    for (const { product, qty, value } of lines) {
        await createInitialInvSnapshot(dayId, product.id, qty, value);

        if (qty > 0) {
            await createInitialInvLot({
                run_id: runId,
                product_id: product.id,
                received_day_id: dayId,
                expiry_day_num: product.perishable === 1
                    ? 1 + product.shelf_life
                    : null,
                qty_received: qty,
                remaining_qty: qty
            });
        };
    };

    return { dayId, openingInvVal };
};

module.exports = {
    getSetupOptions,
    getRuns,
    getRunById,
    runExists,
    runWritable,
    getRunProducts,
    getRunProductById,
    getRunCustomers,
    getRunBrainRules,
    createRunCategory,
    createRunProduct,
    createRunBrainRule,
    createRun,
    createRunProductSnapshot,
    createRunCustomerSnapshot,
    createRunBrainRuleSnapshot,
    updRunStatus,
    createInitialDay,
    createInitialInvSnapshot,
    createInitialInvLot,
    initializeDayZero
};
