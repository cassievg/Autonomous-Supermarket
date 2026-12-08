const { dailiesDb } = require('../../db/dailyData');
const { runsDb } = require('../../db/simRuns');
const { dbAll, dbGet, dbRun, existsInDb } = require('../../db/dbHandler');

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
            status,
            deducted_cash
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            details.product_id,
            dayId,
            details.expected_delivery_day_num,
            details.actual_delivery_day_id ?? null,
            details.total_cost,
            details.qty_ordered,
            details.reason.trim(),
            details.status,
            details.deducted_cash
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
            action
        ) VALUES (?, ?, ?, ?, ?)`,
        [
            dayId,
            details.timestamp.trim(),
            details.product_id ?? null,
            details.event.trim(),
            details.action.trim()
        ]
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
    getTransactionsByDay,
    getTransactionById,
    getTransactionsByRunAndDay,
    getTransactionItems,
    createTransaction,
    createTransactionItem,
    getInvSnapshotsByRun,
    getInvSnapshotsByDay,
    getInvSnapshotsByRunAndDay,
    createInvSnapshot,
    getInvMovementsByRun,
    getInvMovementsByDay,
    getInvMovementsByRunAndDay,
    createInvMovement,
    getInvLotsByRun,
    getInvLotById,
    getInvLotsReceivedByDay,
    getInvLotsExpiringByDay,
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
    createBrainEvent
};