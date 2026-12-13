
const express = require('express');
const brainRuleRouter = express.Router();

const { 
    getBrainRules,
    getBrainRuleById,
    createBrainRule
} = require('../services/fetches/brainRules');

const { SLOW_MOVER_DEFAULTS } = require('../services/variables/variables');

const {
    isValidId,
} = require('../validation/validation');
const { validateBrainRule } = require('../validation/objValidation');
const { getDefaultBrainRules } = require('../db/seeding');

brainRuleRouter.get('/', async (req, res) => {
    try {
        const brainRules = await getBrainRules();

        return res.status(200).json(brainRules);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve brain rules.',
            details: err.message
        });
    };
});

brainRuleRouter.get('/default', async (req, res) => {
    try {
        const rules = getDefaultBrainRules();

        return res.status(200).json(rules);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve default rules.',
            details: err.message
        });
    };
});

brainRuleRouter.get('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid brain rule ID.' });
    };

    try {
        const brainRule = await getBrainRuleById(id);

        if (!brainRule) {
            return res.status(404).json({ error: 'Brain rule not found.' });
        };

        return res.status(200).json(brainRule);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve brain rule.',
            details: err.message
        });
    };
});

brainRuleRouter.post('/', async (req, res) => {
    const details = {
        ...req.body,
        slow_mover_days: SLOW_MOVER_DEFAULTS.slow_mover_days,
        slow_mover_cover: SLOW_MOVER_DEFAULTS.slow_mover_cover
    };

    const validationError = validateBrainRule(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    }

    try {
        const result = await createBrainRule(details);

        return res.status(201).json({
            message: 'Brain rule created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create brain rule.',
            details: err.message
        });
    };
});

module.exports = {
    brainRuleRouter
};
