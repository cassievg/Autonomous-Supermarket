const { brainDb } = require('../../db/brain');
const { dbGet, dbAll, dbRun } = require('../../db/dbHandler');
const { SLOW_MOVER_DEFAULTS } = require('../variables/variables');

const getBrainRules = async () => {
    return await dbAll(
        brainDb,
        `SELECT * FROM brainRules`,
        []
    );
};

const getBrainRuleById = async (id) => {
    return await dbGet(
        brainDb,
        `SELECT * FROM brainRules WHERE id = ?`,
        [id]
    );
};

const brainRuleExists = async (id) => {
    const brainRule = await getBrainRuleById(id);
    return !!brainRule;
};

const createBrainRule = async (details) => {
    if (
        !details ||
        details.min_stock == null ||
        details.close_to_expiry == null ||
        details.target_stock == null
    ) {
        throw new Error(`Invalid brainRule details: ${JSON.stringify(details)}`);
    }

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
            SLOW_MOVER_DEFAULTS.slow_mover_days,
            SLOW_MOVER_DEFAULTS.slow_mover_cover
        ]
    );
};

const updBrainRule = async (id, details) => {
    return await dbRun(
        brainDb,
        `UPDATE brainRules
        SET min_stock = ?,
            close_to_expiry = ?,
            active = ?,
            target_stock = ?
        WHERE id = ?`,
        [
            details.min_stock,
            details.close_to_expiry,
            Number(details.active),
            details.target_stock,
            id
        ]
    );
};

const delBrainRule = async (id) => {
    return await dbRun(
        brainDb,
        `UPDATE brainRules SET active = 0 WHERE id = ?`,
        [id]
    );
};

module.exports = {
    getBrainRules,
    getBrainRuleById,
    brainRuleExists,
    createBrainRule,
    updBrainRule,
    delBrainRule
};