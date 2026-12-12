const express = require('express');
const dayRouter = express.Router();
const txRouter = express.Router();
const invRouter = express.Router();
const replenishesRouter = express.Router();
const brainEventRouter = express.Router();

const {
    runExists,
    runWritable
} = require('../services/fetches/runs');
const {
    getDayRunId,
    getTxRunId,
    productInRun,
    lotMatches,
    dayExists,
    getDaysByRun,
    getDayById,
    getDayByRunAndNum,
    getTransactionsByDay,
    getTransactionById,
    getTransactionItems,
    createTransaction,
    createTransactionItem,
    getInvSnapshotsByRun,
    getInvSnapshotsByDay,
    createInvSnapshot,
    getInvMovementsByRun,
    getInvMovementsByDay,
    createInvMovement,
    getInvLotsByRun,
    getInvLotById,
    createInvLot,
    getReplenishmentsByRun,
    getReplenishmentsByDay,
    getReplenishmentById,
    createReplenishment,
    getBrainEventsByDay,
    getBrainEventsByRun,
    getBrainEventById,
    createBrainEvent
} = require('../services/fetches/dailies');

const {
    isValidId,
    isNonNegativeInteger
} = require('../validation/validation');

const {
    validateTx,
    validateTxItem,
    validateInvLot,
    validateInvMovement,
    validateInvSnapshot,
    validateReplenish,
    validateBrainEvent
} = require('../validation/objValidation');
const { getDefaultInventory } = require('../db/seeding');

const isConstraintError = (err) => err && err.code === 'SQLITE_CONSTRAINT';

// days
dayRouter.get('/runs/:runId/days', async (req, res) => {
    const { runId } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const days = await getDaysByRun(Number(runId));

        return res.status(200).json(days);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve days.',
            details: err.message
        });
    };
});

dayRouter.get('/days/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    try {
        const day = await getDayById(Number(id));

        if (!day) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        return res.status(200).json(day);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve day.',
            details: err.message
        });
    };
});

dayRouter.get('/runs/:runId/days/:dayNum', async (req, res) => {
    const { runId, dayNum } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    if (!isNonNegativeInteger(Number(dayNum)) || Number(dayNum) > 60) {
        return res.status(400).json({ error: 'Invalid day number.' });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const day = await getDayByRunAndNum(Number(runId), Number(dayNum));

        if (!day) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        return res.status(200).json(day);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve day.',
            details: err.message
        });
    };
});

// transactions
txRouter.get('/days/:dayId/transactions', async (req, res) => {
    const { dayId } = req.params;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    try {
        if (!(await dayExists(Number(dayId)))) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        const transactions = await getTransactionsByDay(Number(dayId));

        return res.status(200).json(transactions);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve transactions.',
            details: err.message
        });
    };
});

txRouter.get('/transactions/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid transaction ID.' });
    };

    try {
        const transaction = await getTransactionById(Number(id));

        if (!transaction) {
            return res.status(404).json({ error: 'Transaction not found.' });
        };

        return res.status(200).json(transaction);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve transaction.',
            details: err.message
        });
    };
});

txRouter.get('/transactions/:id/items', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid transaction ID.' });
    };

    try {
        if (!(await getTransactionById(Number(id)))) {
            return res.status(404).json({ error: 'Transaction not found.' });
        };

        const items = await getTransactionItems(Number(id));

        return res.status(200).json(items);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve transaction items.',
            details: err.message
        });
    };
});

txRouter.post('/days/:dayId/transactions', async (req, res) => {
    const { dayId } = req.params;
    const details = req.body;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    const validationError = validateTx(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const runId = await getDayRunId(Number(dayId));

        if (runId === null) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        if (!(await runWritable(runId))) {
            return res.status(409).json({
                error: 'Run no longer accepts history records.'
            });
        };

        const result = await createTransaction(Number(dayId), details);

        return res.status(201).json({
            message: 'Transaction created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create transaction.',
            details: err.message
        });
    };
});

txRouter.post('/transactions/:txId/items', async (req, res) => {
    const { txId } = req.params;
    const details = req.body;

    if (!isValidId(txId)) {
        return res.status(400).json({ error: 'Invalid transaction ID.' });
    };

    const validationError = validateTxItem(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const runId = await getTxRunId(Number(txId));

        if (runId === null) {
            return res.status(404).json({ error: 'Transaction not found.' });
        };

        if (!(await runWritable(runId))) {
            return res.status(409).json({
                error: 'Run no longer accepts history records.'
            });
        };

        if (!(await productInRun(runId, details.product_id))) {
            return res.status(400).json({
                error: 'Product is not part of this run.'
            });
        };

        if (!(await lotMatches(runId, details.lot_id, details.product_id))) {
            return res.status(400).json({
                error: 'Lot does not exist for this product and run.'
            });
        };

        const result = await createTransactionItem(Number(txId), details);

        return res.status(201).json({
            message: 'Transaction item created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create transaction item.',
            details: err.message
        });
    };
});

// inventory snapshots
invRouter.get('/runs/:runId/invSnapshots', async (req, res) => {
    const { runId } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const snapshots = await getInvSnapshotsByRun(Number(runId));

        return res.status(200).json(snapshots);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve inventory snapshots.',
            details: err.message
        });
    };
});

invRouter.get('/days/:dayId/invSnapshots', async (req, res) => {
    const { dayId } = req.params;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    try {
        if (!(await dayExists(Number(dayId)))) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        const snapshots = await getInvSnapshotsByDay(Number(dayId));

        return res.status(200).json(snapshots);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve inventory snapshots.',
            details: err.message
        });
    };
});

invRouter.post('/days/:dayId/invSnapshots', async (req, res) => {
    const { dayId } = req.params;
    const details = req.body;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    const validationError = validateInvSnapshot(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const runId = await getDayRunId(Number(dayId));

        if (runId === null) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        if (!(await runWritable(runId))) {
            return res.status(409).json({
                error: 'Run no longer accepts history records.'
            });
        };

        if (!(await productInRun(runId, details.product_id))) {
            return res.status(400).json({
                error: 'Product is not part of this run.'
            });
        };

        const result = await createInvSnapshot(Number(dayId), details);

        return res.status(201).json({
            message: 'Inventory snapshot created successfully.',
            id: result.id
        });
    } catch (err) {
        if (isConstraintError(err)) {
            return res.status(409).json({
                error: 'Snapshot already exists for this product on this day.'
            });
        };

        return res.status(500).json({
            error: 'Failed to create inventory snapshot.',
            details: err.message
        });
    };
});

// inventory movements
invRouter.get('/runs/:runId/invMovements', async (req, res) => {
    const { runId } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const movements = await getInvMovementsByRun(Number(runId));

        return res.status(200).json(movements);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve inventory movements.',
            details: err.message
        });
    };
});

invRouter.get('/days/:dayId/invMovements', async (req, res) => {
    const { dayId } = req.params;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    try {
        if (!(await dayExists(Number(dayId)))) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        const movements = await getInvMovementsByDay(Number(dayId));

        return res.status(200).json(movements);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve inventory movements.',
            details: err.message
        });
    };
});

invRouter.get('/default', async (req, res) => {
    try {
        const inventory = await getDefaultInventory();

        return res.status(200).json(inventory);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve default inventory.',
            details: err.message
        });
    };
});

invRouter.post('/days/:dayId/invMovements', async (req, res) => {
    const { dayId } = req.params;
    const details = req.body;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    const validationError = validateInvMovement(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const runId = await getDayRunId(Number(dayId));

        if (runId === null) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        if (!(await runWritable(runId))) {
            return res.status(409).json({
                error: 'Run no longer accepts history records.'
            });
        };

        if (!(await productInRun(runId, details.product_id))) {
            return res.status(400).json({
                error: 'Product is not part of this run.'
            });
        };

        if (!(await lotMatches(runId, details.lot_id, details.product_id))) {
            return res.status(400).json({
                error: 'Lot does not exist for this product and run.'
            });
        };

        const result = await createInvMovement(Number(dayId), details);

        return res.status(201).json({
            message: 'Inventory movement created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create inventory movement.',
            details: err.message
        });
    };
});

// inventory lots
invRouter.get('/runs/:runId/invLots', async (req, res) => {
    const { runId } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const lots = await getInvLotsByRun(Number(runId));

        return res.status(200).json(lots);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve inventory lots.',
            details: err.message
        });
    };
});

invRouter.get('/invLots/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid inventory lot ID.' });
    };

    try {
        const lot = await getInvLotById(Number(id));

        if (!lot) {
            return res.status(404).json({ error: 'Inventory lot not found.' });
        };

        return res.status(200).json(lot);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve inventory lot.',
            details: err.message
        });
    };
});

invRouter.post('/runs/:runId/invLots', async (req, res) => {
    const { runId } = req.params;
    const details = req.body;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    const validationError = validateInvLot(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        if (!(await runWritable(Number(runId)))) {
            return res.status(409).json({
                error: 'Run no longer accepts history records.'
            });
        };

        if ((await getDayRunId(details.received_day_id)) !== Number(runId)) {
            return res.status(400).json({
                error: 'Received day does not belong to this run.'
            });
        };

        if (!(await productInRun(Number(runId), details.product_id))) {
            return res.status(400).json({
                error: 'Product is not part of this run.'
            });
        };

        const result = await createInvLot(Number(runId), details);

        return res.status(201).json({
            message: 'Inventory lot created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create inventory lot.',
            details: err.message
        });
    };
});

// replenishments
replenishesRouter.get('/runs/:runId/replenishments', async (req, res) => {
    const { runId } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const replenishments = await getReplenishmentsByRun(Number(runId));

        return res.status(200).json(replenishments);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve replenishments.',
            details: err.message
        });
    };
});

replenishesRouter.get('/days/:dayId/replenishments', async (req, res) => {
    const { dayId } = req.params;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    try {
        if (!(await dayExists(Number(dayId)))) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        const replenishments = await getReplenishmentsByDay(Number(dayId));

        return res.status(200).json(replenishments);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve replenishments.',
            details: err.message
        });
    };
});

replenishesRouter.get('/replenishments/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid replenishment ID.' });
    };

    try {
        const replenishment = await getReplenishmentById(Number(id));

        if (!replenishment) {
            return res.status(404).json({ error: 'Replenishment not found.' });
        };

        return res.status(200).json(replenishment);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve replenishment.',
            details: err.message
        });
    };
});

replenishesRouter.post('/days/:dayId/replenishments', async (req, res) => {
    const { dayId } = req.params;
    const details = req.body;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    const validationError = validateReplenish(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const runId = await getDayRunId(Number(dayId));

        if (runId === null) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        if (!(await runWritable(runId))) {
            return res.status(409).json({
                error: 'Run no longer accepts history records.'
            });
        };

        if (!(await productInRun(runId, details.product_id))) {
            return res.status(400).json({
                error: 'Product is not part of this run.'
            });
        };

        if (
            details.actual_delivery_day_id != null &&
            (await getDayRunId(details.actual_delivery_day_id)) !== runId
        ) {
            return res.status(400).json({
                error: 'Delivery day does not belong to this run.'
            });
        };

        const result = await createReplenishment(Number(dayId), details);

        return res.status(201).json({
            message: 'Replenishment created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create replenishment.',
            details: err.message
        });
    };
});

// brain events
brainEventRouter.get('/days/:dayId/brainEvents', async (req, res) => {
    const { dayId } = req.params;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    try {
        if (!(await dayExists(Number(dayId)))) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        const events = await getBrainEventsByDay(Number(dayId));

        return res.status(200).json(events);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve brain events.',
            details: err.message
        });
    };
});

brainEventRouter.get('/runs/:runId/brainEvents', async (req, res) => {
    const { runId } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        if (!(await runExists(Number(runId)))) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const events = await getBrainEventsByRun(Number(runId));

        return res.status(200).json(events);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve brain events.',
            details: err.message
        });
    };
});

brainEventRouter.get('/brainEvents/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid brain event ID.' });
    };

    try {
        const event = await getBrainEventById(Number(id));

        if (!event) {
            return res.status(404).json({ error: 'Brain event not found.' });
        };

        return res.status(200).json(event);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve brain event.',
            details: err.message
        });
    };
});

brainEventRouter.post('/days/:dayId/brainEvents', async (req, res) => {
    const { dayId } = req.params;
    const details = req.body;

    if (!isValidId(dayId)) {
        return res.status(400).json({ error: 'Invalid day ID.' });
    };

    const validationError = validateBrainEvent(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const runId = await getDayRunId(Number(dayId));

        if (runId === null) {
            return res.status(404).json({ error: 'Day not found.' });
        };

        if (!(await runWritable(runId))) {
            return res.status(409).json({
                error: 'Run no longer accepts history records.'
            });
        };

        if (
            details.product_id != null &&
            !(await productInRun(runId, details.product_id))
        ) {
            return res.status(400).json({
                error: 'Product is not part of this run.'
            });
        };

        const result = await createBrainEvent(Number(dayId), details);

        return res.status(201).json({
            message: 'Brain event created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create brain event.',
            details: err.message
        });
    };
});

module.exports = {
    dayRouter,
    txRouter,
    invRouter,
    replenishesRouter,
    brainEventRouter
};