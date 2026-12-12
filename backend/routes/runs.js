const express = require('express');
const runRouter = express.Router();

const { getDaysByRun } = require('../services/fetches/dailies');
const {
    getSetupOptions,
    getRuns,
    getRunById,
    getRunProducts,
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
} = require('../services/fetches/runs');

const { isValidId } = require('../validation/validation');

const {
    validateRunRefs,
    validateRunSetup
} = require('../validation/objValidation');

const {
    OPENING_INVENTORY_BUDGET,
    OPENING_OPERATING_CASH,
    DEFAULT_DURATION,
    STATUSES
} = require('../services/variables/variables');

const { calcOpenInvVal } = require('../services/calculations/invCalc');
const { cleanupRun } = require('../services/helpers/runCleanup');
const { initSim, startSimulation } = require('../engine/daily/simulation');
const { getRunReportData } = require('../services/reports/reportCalc');

runRouter.get('/setup-options', async (req, res) => {
    try {
        const options = await getSetupOptions();

        return res.status(200).json({
            default_duration: DEFAULT_DURATION,
            ...options
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve run setup options.',
            details: err.message
        });
    };
});

runRouter.get('/', async (req, res) => {
    try {
        const runs = await getRuns();

        return res.status(200).json(runs);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve runs.',
            details: err.message
        });
    };
});

runRouter.get('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        const run = await getRunById(Number(id));

        if (!run) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const [
            products,
            customers,
            brainRules,
            days
        ] = await Promise.all([
            getRunProducts(Number(id)),
            getRunCustomers(Number(id)),
            getRunBrainRules(Number(id)),
            getDaysByRun(Number(id))
        ]);

        return res.status(200).json({
            ...run,
            products,
            customers,
            brain_rules: brainRules,
            days
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve run.',
            details: err.message
        });
    };
});

runRouter.get('/:id/report', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid run ID.' });
    };

    try {
        const run = await getRunById(Number(id));

        if (!run) {
            return res.status(404).json({ error: 'Run not found.' });
        };

        const report = await getRunReportData(id);

        return res.status(200).json({
            ...report
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve run report.',
            details: err.message
        });
    };
});

runRouter.post('/', async (req, res) => {
    try {
        const runId = await initSim(req.body);

        return res.status(201).json({
            message: 'Run initialized successfully.',
            run_id: runId,
            status: STATUSES.READY
        });
    } catch (err) {
        console.log(err);

        return res.status(400).json({
            error: err.message || 'Failed to initialize run.'
        });
    };
});

runRouter.post('/:runId/start', async (req, res) => {
    const { runId } = req.params;

    if (!isValidId(runId)) {
        return res.status(400).json({
            error: 'Invalid run ID.'
        });
    };

    try {
        const run = await getRunById(runId);

        if (!run) {
            return res.status(404).json({
                error: 'Run not found.'
            });
        };

        if (run.status !== STATUSES.READY) {
            return res.status(409).json({
                error: 'This run is not ready to start.'
            });
        };

        const updated = await updRunStatus(
            runId,
            STATUSES.RUNNING,
            STATUSES.READY
        );

        if (updated.changes !== 1) {
            return res.status(409).json({
                error: 'This run is not ready to start.'
            });
        };

        res.status(202).json({
            message: 'Simulation started successfully.',
            status: STATUSES.RUNNING
        });

        setImmediate(async () => {
            try {
                await startSimulation(runId);
                await updRunStatus(runId, STATUSES.COMPLETED);
            } catch (err) {
                console.error('Simulation failed:', err);
                await updRunStatus(runId, STATUSES.FAILED);
            };
        });

    } catch (err) {
        console.error(err);

        return res.status(500).json({
            error: 'Failed to start simulation.'
        });
    };
});

module.exports = {
    runRouter
};