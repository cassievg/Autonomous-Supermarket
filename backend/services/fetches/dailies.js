const { dailiesDb } = require('../../db/dailyData');
const { runsDb } = require('../../db/simRuns');
const { dbAll, dbGet, dbRun, existsInDb } = require('../../db/dbHandler');
const { BRAIN_EVENTS, REPLENISHMENT_STATUSES } = require('../variables/variables');

const getDayId = async (runId, dayNum) => {
    const day = await dbGet(
        dailiesDb,
        `SELECT id FROM days WHERE run_id = ? AND day_num = ?`,
        [runId, dayNum]
    );

    return day?.id;
};

const getDayRunId = async (dayId) => {
    const day = await dbGet(
        dailiesDb,
        `SELECT run_id FROM days WHERE id = ?`,
        [dayId]
    );

    return day ? day.run_id : null;
};

const getTxRunId = async (txId) => {
    const tx = await dbGet(
        dailiesDb,
        `SELECT day_id FROM tx WHERE id = ?`,
        [txId]
    );

    return tx ? getDayRunId(tx.day_id) : null;
};

const productInRun = (runId, productId) => existsInDb(
    runsDb,
    `SELECT id FROM runProducts WHERE run_id = ? AND product_id = ?`,
    [runId, productId]
);

const lotMatches = (runId, lotId, productId) => existsInDb(
    dailiesDb,
    `SELECT id FROM invLots WHERE id = ? AND run_id = ? AND product_id = ?`,
    [lotId, runId, productId]
);

const dayExists = (dayId) => existsInDb(
    dailiesDb,
    `SELECT id FROM days WHERE id = ?`,
    [dayId]
);

const getDaysByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM days WHERE run_id = ? ORDER BY day_num ASC`,
        [runId]
    );
};

const getDayById = async (id) => {
    return await dbGet(
        dailiesDb,
        `SELECT * FROM days WHERE id = ?`,
        [id]
    );
};

const getDayByRunAndNum = async (runId, dayNum) => {
    return await dbGet(
        dailiesDb,
        `SELECT * FROM days WHERE run_id = ? AND day_num = ?`,
        [runId, dayNum]
    );
};

const createDay = async (details) => {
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
            details.day_num,
            details.day_name.trim(),
            details.total_customers_visits,
            details.units_sold,
            details.total_transactions,
            details.total_sales,
            details.cogs,
            details.gross_profit,
            details.write_off,
            details.closing_cash,
            details.closing_inv_val
        ]
    );
};

const updateDay = async (id, details) => {
    return await dbRun(
        dailiesDb,
        `UPDATE days
        SET
            total_customers_visits = ?,
            units_sold = ?,
            total_transactions = ?,
            total_sales = ?,
            cogs = ?,
            gross_profit = ?,
            write_off = ?,
            closing_cash = ?,
            closing_inv_val = ?
        WHERE id = ?`,
        [
            details.total_customers_visits,
            details.units_sold,
            details.total_transactions,
            details.total_sales,
            details.cogs,
            details.gross_profit,
            details.write_off,
            details.closing_cash,
            details.closing_inv_val,
            id
        ]
    );
};

const getTransactionsByDay = async (dayId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM tx WHERE day_id = ? ORDER BY timestamp ASC, id ASC`,
        [dayId]
    );
};

const getTransactionById = async (id) => {
    return await dbGet(
        dailiesDb,
        `SELECT * FROM tx WHERE id = ?`,
        [id]
    );
};

const getTransactionsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT tx.*
        FROM tx
        JOIN days ON tx.day_id = days.id
        WHERE days.run_id = ?
        ORDER BY days.day_num ASC, tx.timestamp ASC`,
        [runId]
    );
};

const getTransactionsByRunAndDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT t.*
        FROM tx t
        JOIN days d ON d.id = t.day_id
        WHERE d.run_id = ? AND d.day_num = ?
        ORDER BY t.timestamp ASC`,
        [runId, dayNum]
    );
};

const getTransactionItems = async (txId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM txItems WHERE tx_id = ? ORDER BY id ASC`,
        [txId]
    );
};

const getTransactionItemsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT ti.*
        FROM txItems ti
        JOIN tx t ON t.id = ti.tx_id
        JOIN days d ON d.id = t.day_id
        WHERE d.run_id = ?
        ORDER BY t.timestamp ASC`,
        [runId]
    );
};

const getRevenueByRun = async (runId) => {
    return await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(t.total_price), 0) AS total_revenue
        FROM tx t
        JOIN days d ON d.id = t.day_id  
        WHERE d.run_id = ?`,
        [runId]
    );
};

const getRevenueByRunAndDay = async (runId, dayNum) => {
    return await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(t.total_price), 0) AS total_revenue
        FROM tx t
        JOIN days d ON d.id = t.day_id
        WHERE d.run_id = ?
            AND d.day_num = ?`,
        [runId, dayNum]
    );
};

const getCogsByRun = async (runId) => {
    return await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(t.total_cogs), 0) AS total_cogs
        FROM tx t
        JOIN days d ON d.id = t.day_id
        WHERE d.run_id = ?`,
        [runId]
    );
};

const getCogsByRunAndDay = async (runId, dayNum) => {
    return await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(t.total_cogs), 0) AS total_cogs
        FROM tx t
        JOIN days d ON d.id = t.day_id
        WHERE d.run_id = ?
            AND d.day_num = ?`,
        [runId, dayNum]
    );
};

const createTransaction = async (dayId, details) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO tx (
            day_id,
            timestamp,
            customer_id,
            total_price,
            total_cogs
        ) VALUES (?, ?, ?, ?, ?)`,
        [
            dayId,
            details.timestamp.trim(),
            details.customer_id,
            details.total_price,
            details.total_cogs
        ]
    );
};

const createTransactionItem = async (txId, details) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO txItems (
            tx_id,
            lot_id,
            product_id,
            qty,
            unit_price,
            unit_cost,
            line_price,
            line_cogs
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            txId,
            details.lot_id,
            details.product_id,
            details.qty,
            details.unit_price,
            details.unit_cost,
            details.line_price,
            details.line_cogs
        ]
    );
};

const createTransactionItems = async (txId, items) => {
    if (items.length === 0) return;

    const placeholders = items
        .map(() => '(?, ?, ?, ?, ?, ?, ?, ?)')
        .join(', ');

    const params = items.flatMap(item => [
        txId,
        item.lot_id,
        item.product_id,
        item.qty,
        item.unit_price,
        item.unit_cost,
        item.line_price,
        item.line_cogs
    ]);

    return await dbRun(
        dailiesDb,
        `INSERT INTO txItems (
            tx_id,
            lot_id,
            product_id,
            qty,
            unit_price,
            unit_cost,
            line_price,
            line_cogs
        ) VALUES ${placeholders}`,
        params
    );
};

const getInvSnapshotsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT invSnapshots.*
        FROM invSnapshots
        JOIN days ON invSnapshots.day_id = days.id
        WHERE days.run_id = ?
        ORDER BY days.day_num ASC, invSnapshots.product_id ASC`,
        [runId]
    );
};

const getInvSnapshotsByDay = async (dayId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM invSnapshots WHERE day_id = ? ORDER BY product_id ASC`,
        [dayId]
    );
};

const getInvSnapshotsByRunAndDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT s.*
         FROM invSnapshots s
         JOIN days d ON d.id = s.day_id
         WHERE d.run_id = ? AND d.day_num = ?`,
        [runId, dayNum]
    );
};

const createInvSnapshot = async (dayId, details) => {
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
            details.product_id,
            details.closing_qty,
            details.closing_val,
            details.units_sold_today
        ]
    );
};

const createInvSnapshots = async (dayId, snapshots) => {
    const batchSize = 100;

    for (let i = 0; i < snapshots.length; i += batchSize) {
        const batch = snapshots.slice(i, i + batchSize);

        const placeholders = batch
            .map(() => '(?, ?, ?, ?, ?)')
            .join(', ');

        const values = [];

        for (const snapshot of batch) {
            values.push(
                dayId,
                snapshot.product_id,
                snapshot.closing_qty,
                snapshot.closing_val,
                snapshot.units_sold_today
            );
        };

        await dbRun(
            dailiesDb,
            `INSERT INTO invSnapshots (
                day_id,
                product_id,
                closing_qty,
                closing_val,
                units_sold_today
            ) VALUES ${placeholders}`,
            values
        );
    };
};

const getInvMovementsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT invMovements.*
        FROM invMovements
        JOIN days ON invMovements.day_id = days.id
        WHERE days.run_id = ?
        ORDER BY days.day_num ASC, invMovements.id ASC`,
        [runId]
    );
};

const getInvMovementsByDay = async (dayId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM invMovements WHERE day_id = ? ORDER BY id ASC`,
        [dayId]
    );
};

const getInvMovementsByRunAndDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT m.*
        FROM invMovements m
        JOIN days d ON d.id = m.day_id
        WHERE d.run_id = ? AND d.day_num = ?
        ORDER BY m.timestamp ASC`,
        [runId, dayNum]
    );
};

const getExpiredByRun = async (runId) => {
    return await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(-m.qty_change), 0) AS expired_qty
        FROM invMovements m
        JOIN days d ON d.id = m.day_id
        WHERE d.run_id = ?
            AND m.movement_type = 'EXPIRED'`,
        [runId]
    );
};

const getExpiredByRunAndDay = async (runId, dayNum) => {
    return await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(-m.qty_change), 0) AS expired_qty
        FROM invMovements m
        JOIN days d ON d.id = m.day_id
        WHERE d.run_id = ?
            AND d.day_num = ?
            AND m.movement_type = 'EXPIRED'`,
        [runId, dayNum]
    );
};

const createInvMovement = async (dayId, details) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO invMovements (
            day_id,
            timestamp,
            product_id,
            lot_id,
            movement_type,
            qty_change
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            dayId,
            details.timestamp.trim(),
            details.product_id,
            details.lot_id,
            details.movement_type,
            details.qty_change
        ]
    );
};

const createInvMovements = async (movements) => {
    const placeholders = movements.map(() => '(?, ?, ?, ?, ?, ?)').join(', ');

    const params = movements.flatMap(movement => [
        movement.day_id,
        movement.timestamp.trim(),
        movement.product_id,
        movement.lot_id,
        movement.movement_type,
        movement.qty_change
    ]);

    return await dbRun(
        dailiesDb,
        `INSERT INTO invMovements (
            day_id,
            timestamp,
            product_id,
            lot_id,
            movement_type,
            qty_change
        ) VALUES ${placeholders}`,
        params
    );
};

const getInvLotsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM invLots WHERE run_id = ? ORDER BY received_day_id ASC, id ASC`,
        [runId]
    );
};

const getInvLotById = async (id) => {
    return await dbGet(
        dailiesDb,
        `SELECT * FROM invLots WHERE id = ?`,
        [id]
    );
};

const getInvLotsReceivedByDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT l.*
        FROM invLots l
        JOIN days d ON d.id = l.received_day_id
        WHERE l.run_id = ? AND d.day_num = ?`,
        [runId, dayNum]
    );
};

const getInvLotsExpiringByDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT *
        FROM invLots
        WHERE run_id = ? AND expiry_day_num = ?`,
        [runId, dayNum]
    );
};

const getLotsCloseToExpiry = async (runId, dayNum, threshold) => {
    return await dbAll(
        dailiesDb,
        `SELECT *
        FROM invLots
        WHERE run_id = ?
            AND expiry_day_num > ?
            AND expiry_day_num <= ?
            AND remaining_qty > 0
            ORDER BY expiry_day_num ASC`,
        [
            runId,
            dayNum,
            dayNum + threshold,
        ]
    );
};

const createInvLot = async (runId, details) => {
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
            runId,
            details.product_id,
            details.received_day_id,
            details.expiry_day_num ?? null,
            details.qty_received,
            details.remaining_qty
        ]
    );
};

const removeFromLot = async (lotId, qty) => {
    return dbRun(
        dailiesDb,
        `UPDATE invLots
        SET remaining_qty = remaining_qty - ?
        WHERE id = ?
        AND remaining_qty >= ?`,
        [
            qty,
            lotId,
            qty
        ]
    );
};

const expireInvLot = async (lotId) => {
    return dbRun(
        dailiesDb,
        `UPDATE invLots
        SET remaining_qty = 0
        WHERE id = ?`,
        [lotId]
    );
};

const getReplenishmentsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT replenishes.*
        FROM replenishes
        JOIN days ON replenishes.order_day_id = days.id
        WHERE days.run_id = ?
        ORDER BY days.day_num ASC, replenishes.id ASC`,
        [runId]
    );
};

const getReplenishmentsByDay = async (dayId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM replenishes
        WHERE order_day_id = ? OR actual_delivery_day_id = ?
        ORDER BY id ASC`,
        [dayId, dayId]
    );
};

const getReplenishmentById = async (id) => {
    return await dbGet(
        dailiesDb,
        `SELECT * FROM replenishes WHERE id = ?`,
        [id]
    );
};

const getReplenishmentsByOrderDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT r.*
        FROM replenishes r
        JOIN days d ON d.id = r.order_day_id
        WHERE d.run_id = ? AND d.day_num = ?`,
        [runId, dayNum]
    );
};

const getReplenishmentsByDeliveryDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT r.*
        FROM replenishes r
        JOIN days d ON d.id = r.order_day_id
        WHERE d.run_id = ?
        AND r.expected_delivery_day_num = ?`,
        [runId, dayNum]
    );
};

const createReplenishment = async (dayId, details) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO replenishes (
            product_id,
            order_day_id,
            expected_delivery_day_num,
            actual_delivery_day_id,
            total_cost,
            qty_ordered,
            reason,
            status
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            details.product_id,
            dayId,
            details.expected_delivery_day_num,
            details.actual_delivery_day_id ?? null,
            details.total_cost,
            details.qty_ordered,
            details.reason.trim(),
            details.status
        ]
    );
};

const receiveReplenishment = async (id, dayId) => {
    return dbRun(
        dailiesDb,
        `UPDATE replenishes
        SET status = ?, actual_delivery_day_id = ?
        WHERE id = ?`,
        ['RECEIVED', dayId, id]
    );
};

const getBrainEventsByDay = async (dayId) => {
    return await dbAll(
        dailiesDb,
        `SELECT * FROM brainEvents WHERE day_id = ? ORDER BY timestamp ASC, id ASC`,
        [dayId]
    );
};

const getBrainEventsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT brainEvents.*
        FROM brainEvents
        JOIN days ON brainEvents.day_id = days.id
        WHERE days.run_id = ?
        ORDER BY days.day_num ASC, brainEvents.timestamp ASC, brainEvents.id ASC`,
        [runId]
    );
};

const getBrainEventById = async (id) => {
    return await dbGet(
        dailiesDb,
        `SELECT * FROM brainEvents WHERE id = ?`,
        [id]
    );
};

const getBrainEventsByRunAndDay = async (runId, dayNum) => {
    return dbAll(
        dailiesDb,
        `SELECT e.*
        FROM brainEvents e
        JOIN days d ON d.id = e.day_id
        WHERE d.run_id = ? AND d.day_num = ?
        ORDER BY e.timestamp ASC`,
        [runId, dayNum]
    );
};

const createBrainEvent = async (dayId, details) => {
    return await dbRun(
        dailiesDb,
        `INSERT INTO brainEvents (
            day_id,
            timestamp,
            product_id,
            event,
            action,
            outcome_message
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            dayId,
            details.timestamp.trim(),
            details.product_id ?? null,
            details.event.trim(),
            details.action.trim(),
            details.outcome_message.trim()
        ]
    );
};

const getClosingCashByRun = async (runId) => {
    return await dbGet(
        dailiesDb,
        `SELECT closing_cash
        FROM days
        WHERE run_id = ?
            AND day_num = 60`,
        [runId]
    );
};

const saveUnmetDemand = async (dayId, unmetDemand) => {
    for (const item of unmetDemand) {
        await dbRun(
            dailiesDb,
            `INSERT INTO unmetDemand (
                day_id,
                customer_id,
                product_id,
                requested_qty,
                allocated_qty,
                unfulfilled_qty
            ) VALUES (?, ?, ?, ?, ?, ?)`,
            [
                dayId,
                item.customer_id,
                item.product_id,
                item.requested_qty,
                item.allocated_qty,
                item.unfulfilled_qty
            ]
        );
    };
};

const getUnmetDemandByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT
            ud.*,
            d.day_num
        FROM unmetDemand ud
        JOIN days d ON d.id = ud.day_id
        WHERE d.run_id = ?
        ORDER BY d.day_num, ud.id`,
        [runId]
    );
};

const getUnmetDemandByRunAndDay = async (runId, dayNum) => {
    return await dbAll(
        dailiesDb,
        `SELECT
            ud.*,
            d.day_num
        FROM unmetDemand ud
        JOIN days d ON d.id = ud.day_id
        WHERE d.run_id = ?
            AND d.day_num = ?
        ORDER BY ud.id ASC`,
        [runId, dayNum]
    );
};

const getProductSalesByRunAndDayRange = async (
    runId,
    startDayNum,
    endDayNum
) => {
    return await dbAll(
        dailiesDb,
        `SELECT
            m.product_id,
            SUM(ABS(m.qty_change)) AS units_sold
        FROM invMovements m
        JOIN days d ON d.id = m.day_id
        WHERE d.run_id = ?
            AND d.day_num BETWEEN ? AND ?
            AND m.movement_type = 'SOLD'
        GROUP BY m.product_id`,
        [runId, startDayNum, endDayNum]
    );
};

const getSlowMoverProductsByRun = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT DISTINCT be.product_id
        FROM brainEvents be
        JOIN days d ON d.id = be.day_id
        WHERE d.run_id = ?
            AND be.event = ?`,
        [runId, BRAIN_EVENTS.SLOW_MOVER]
    );
};

const getOutstandingOrdersByProduct = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT
            r.product_id,
            COALESCE(SUM(r.qty_ordered), 0) AS outstanding_qty
        FROM replenishes r
        JOIN days d ON d.id = r.order_day_id
        WHERE d.run_id = ?
            AND r.status = ?
        GROUP BY r.product_id`,
        [runId, REPLENISHMENT_STATUSES.ORDERED]
    );
};

const getTotalRemainingQtyByProduct = async (runId) => {
    return await dbAll(
        dailiesDb,
        `SELECT
            product_id,
            COALESCE(SUM(remaining_qty), 0) AS total_remaining_qty
        FROM invLots
        WHERE run_id = ?
        GROUP BY product_id`,
        [runId]
    );
};

module.exports = {
    getDayId,
    getDayRunId,
    getTxRunId,
    productInRun,
    lotMatches,
    dayExists,
    getDaysByRun,
    getDayById,
    getDayByRunAndNum,
    createDay,
    updateDay,
    getTransactionsByDay,
    getTransactionById,
    getTransactionsByRun,
    getTransactionsByRunAndDay,
    getRevenueByRun,
    getRevenueByRunAndDay,
    getCogsByRun,
    getCogsByRunAndDay,
    getTransactionItems,
    getTransactionItemsByRun,
    createTransaction,
    createTransactionItem,
    createTransactionItems,
    getInvSnapshotsByRun,
    getInvSnapshotsByDay,
    getInvSnapshotsByRunAndDay,
    createInvSnapshot,
    createInvSnapshots,
    getInvMovementsByRun,
    getInvMovementsByDay,
    getInvMovementsByRunAndDay,
    getExpiredByRun,
    getExpiredByRunAndDay,
    createInvMovement,
    createInvMovements,
    getInvLotsByRun,
    getInvLotById,
    getInvLotsReceivedByDay,
    getInvLotsExpiringByDay,
    getLotsCloseToExpiry,
    createInvLot,
    removeFromLot,
    expireInvLot,
    getReplenishmentsByRun,
    getReplenishmentsByDay,
    getReplenishmentById,
    getReplenishmentsByDeliveryDay,
    getReplenishmentsByOrderDay,
    createReplenishment,
    receiveReplenishment,
    getBrainEventsByDay,
    getBrainEventsByRun,
    getBrainEventById,
    getBrainEventsByRunAndDay,
    createBrainEvent,
    getClosingCashByRun,
    saveUnmetDemand,
    getUnmetDemandByRun,
    getUnmetDemandByRunAndDay,
    getProductSalesByRunAndDayRange,
    getSlowMoverProductsByRun,
    getOutstandingOrdersByProduct,
    getTotalRemainingQtyByProduct
};