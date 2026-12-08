const { productsDb } = require('../../db/products');
const { brainDb } = require('../../db/brain');
const { dailiesDb } = require('../../db/dailyData');
const { runsDb } = require('../../db/simRuns');
const { dbRun } = require('../../db/dbHandler');

const cleanupRun = async (created) => {
    const errors = [];

    const tryDelete = async (db, sql, params) => {
        try {
            await dbRun(db, sql, params);
        } catch (err) {
            errors.push(err);
        };
    };

    if (created.runId !== null) {
        const dayIds = `SELECT id FROM days WHERE run_id = ?`;

        // children first, then days, then the run
        await tryDelete(
            dailiesDb,
            `DELETE FROM txItems WHERE tx_id IN (
                SELECT id FROM tx WHERE day_id IN (${dayIds})
            )`,
            [created.runId]
        );

        await tryDelete(
            dailiesDb,
            `DELETE FROM tx WHERE day_id IN (${dayIds})`,
            [created.runId]
        );

        await tryDelete(
            dailiesDb,
            `DELETE FROM invMovements WHERE day_id IN (${dayIds})`,
            [created.runId]
        );

        await tryDelete(
            dailiesDb,
            `DELETE FROM invSnapshots WHERE day_id IN (${dayIds})`,
            [created.runId]
        );

        await tryDelete(
            dailiesDb,
            `DELETE FROM replenishes WHERE order_day_id IN (${dayIds})`,
            [created.runId]
        );

        await tryDelete(
            dailiesDb,
            `DELETE FROM brainEvents WHERE day_id IN (${dayIds})`,
            [created.runId]
        );

        await tryDelete(
            dailiesDb,
            `DELETE FROM invLots WHERE run_id = ?`,
            [created.runId]
        );

        await tryDelete(
            dailiesDb,
            `DELETE FROM days WHERE run_id = ?`,
            [created.runId]
        );

        await tryDelete(
            runsDb,
            `DELETE FROM runProducts WHERE run_id = ?`,
            [created.runId]
        );

        await tryDelete(
            runsDb,
            `DELETE FROM runCusts WHERE run_id = ?`,
            [created.runId]
        );

        await tryDelete(
            runsDb,
            `DELETE FROM runBrainRules WHERE run_id = ?`,
            [created.runId]
        );

        await tryDelete(
            runsDb,
            `DELETE FROM runs WHERE id = ?`,
            [created.runId]
        );
    };

    for (const id of created.productIds) {
        await tryDelete(
            productsDb,
            `DELETE FROM products WHERE id = ?`,
            [id]
        );
    };

    for (const id of created.brainRuleIds) {
        await tryDelete(
            brainDb,
            `DELETE FROM brainRules WHERE id = ?`,
            [id]
        );
    };

    for (const id of created.categoryIds) {
        await tryDelete(
            productsDb,
            `DELETE FROM categories WHERE id = ?`,
            [id]
        );
    };

    return errors;
};

module.exports = {
    cleanupRun
};