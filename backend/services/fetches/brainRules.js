const { brainDb } = require('../../db/brain');
const { dbGet, dbAll, dbRun } = require('../../db/dbHandler');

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
    return await dbRun(
        brainDb,
        `INSERT INTO brainRules (
            min_stock,
            close_to_expiry
        ) VALUES (?, ?)`,
        [
            details.min_stock,
            details.close_to_expiry
        ]
    );
};

const updBrainRule = async (id, details) => {
    return await dbRun(
        brainDb,
        `UPDATE brainRules
        SET min_stock = ?,
            close_to_expiry = ?,
            active = ?
        WHERE id = ?`,
        [
            details.min_stock,
            details.close_to_expiry,
            Number(details.active),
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