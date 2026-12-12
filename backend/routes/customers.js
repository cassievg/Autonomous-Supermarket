const express = require('express');
const customerRouter = express.Router();

const {
    getCustomerByActive,
    getCustomers,
    getCustomerById,
    customerExists,
    createCustomer,
    updCustomer,
    delCustomer
} = require('../services/fetches/customers');

const {
    categoryExists
} = require('../services/fetches/products');

const {
    isValidId,
} = require('../validation/validation');
const { validateCustomer } = require('../validation/objValidation');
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

customerRouter.post('/', async (req, res) => {
    const details = req.body;
    const validationError = validateCustomer(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        if (!(await categoryExists(details.preferred_category))) {
            return res.status(400).json({ error: 'Category does not exist.' });
        };

        const result = await createCustomer(details);

        return res.status(201).json({
            message: 'Customer created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create customer.',
            details: err.message
        });
    };
});

customerRouter.put('/:id', async (req, res) => {
    const { id } = req.params;
    const details = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid customer ID.' });
    };

    const validationError = validateCustomer(details, true);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        if (!(await customerExists(id))) {
            return res.status(404).json({
                error: 'Customer not found.'
            });
        };

        if (!(await categoryExists(details.preferred_category))) {
            return res.status(400).json({ error: 'Category does not exist.' });
        };

        await updCustomer(id, details);

        return res.status(200).json({
            message: 'Customer updated successfully.'
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to update customer.',
            details: err.message
        });
    };
});

customerRouter.delete('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({ error: 'Invalid customer ID.' });
    };

    try {
        if (!(await customerExists(id))) {
            return res.status(404).json({
                error: 'Customer not found.'
            });
        };

        await delCustomer(id);

        return res.status(200).json({
            message: 'Customer deactivated successfully.'
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to delete customer.',
            details: err.message
        });
    };
});

module.exports = {
    customerRouter
};