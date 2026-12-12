
const express = require('express');
const brainRuleRouter = express.Router();

const { 
    getBrainRules,
    getBrainRuleById,
    brainRuleExists,
    createBrainRule,
    updBrainRule,
    delBrainRule
} = require('../services/fetches/brainRules');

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
    const details = req.body;
    const validationError = validateBrainRule(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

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

brainRuleRouter.put('/:id', async (req, res) => {
    const { id } = req.params;
    const details = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid brain rule ID.' });
    };

    const validationError = validateBrainRule(details, true);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        if (!(await brainRuleExists(id))) {
            return res.status(404).json({
                error: 'Brain rule not found.'
            });
        };

        await updBrainRule(id, details);

        return res.status(200).json({
            message: 'Brain rule updated successfully.'
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to update brain rule.',
            details: err.message
        });
    };
});

brainRuleRouter.delete('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid brain rule ID.' });
    };

    try {
        if (!(await brainRuleExists(id))) {
            return res.status(404).json({
                error: 'Brain rule not found.'
            });
        };

        await delBrainRule(id);

        return res.status(200).json({
            message: 'Brain rule deactivated successfully.'
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to delete brain rule.',
            details: err.message
        });
    }; 
});

module.exports = {
    brainRuleRouter
};
