const express = require('express');
const invRouter = express.Router();

const { getDefaultInventory } = require('../db/seeding');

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

module.exports = {
    invRouter
};