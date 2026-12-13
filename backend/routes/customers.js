const express = require('express');
const customerRouter = express.Router();

const {
    getCustomerByActive,
    getCustomers,
    getCustomerById
} = require('../services/fetches/customers');

const {
    isValidId,
} = require('../validation/validation');

const { getDefaultCustomers } = require('../db/seeding');

customerRouter.get('/', async (req, res) => {
    const { active } = req.query;

    if (active !== undefined && !['0', '1'].includes(active)) {
        return res.status(400).json({
            error: 'Active filter must be either 0 or 1.'
        });
    };

    try {
        const customers = active === undefined
            ? await getCustomers()
            : await getCustomerByActive(active);

        return res.status(200).json(customers);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve customers.',
            details: err.message
        });
    };
});

customerRouter.get('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid customer ID.' });
    };

    try {
        const customer = await getCustomerById(id);

        if (!customer) {
            return res.status(404).json({
                error: 'Customer not found.'
            });
        };

        return res.status(200).json(customer);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve customer.',
            details: err.message
        });
    };
});

customerRouter.get('/default', async (req, res) => {
    try {
        const customers = getDefaultCustomers();

        return res.status(200).json(customers);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve default customers.',
            details: err.message
        });
    };
});

module.exports = {
    customerRouter
};