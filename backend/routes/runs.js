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
    updRunStatus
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

const { calcOpenInvVal } = require('../services/calculations/openInv');
const { cleanupRun } = require('../services/helpers/runCleanup');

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

runRouter.post('/', async (req, res) => {
    const details = req.body;
    const validationError = validateRunSetup(details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    const created = {
        categoryIds: [],
        productIds: [],
        brainRuleIds: [],
        runId: null,
        dayId: null
    };

    try {
        const refs = await validateRunRefs(details);

        if (refs.error) {
            return res.status(400).json({ error: refs.error });
        };

        const openingInvVal = calcOpenInvVal(details, refs.products);

        if (openingInvVal > OPENING_INVENTORY_BUDGET) {
            return res.status(400).json({
                error: 'Opening inventory exceeds the A$40,000 budget.'
            });
        };

        const products = [...refs.products];
        const customers = [...refs.customers];
        const brainRules = [...refs.brainRules];

        const initialQtys = new Map(
            details.initial_inventory.map(item => [
                item.product_id,
                item.quantity
            ])
        );

        const categoryIdsByName = new Map(
            refs.categories.map(category => [
                category.name.trim().toLowerCase(),
                category.id
            ])
        );

        const categoryNames = new Map(
            refs.categories.map(category => [
                category.id,
                category.name
            ])
        );

        for (const category of details.new_categories) {
            const categoryName = category.name.trim();
            const result = await createRunCategory(categoryName);

            created.categoryIds.push(result.id);

            categoryIdsByName.set(categoryName.toLowerCase(), result.id);
            categoryNames.set(result.id, categoryName);
        };

        for (const product of details.new_products) {
            const categoryId = product.category_id ??
                categoryIdsByName.get(product.new_category_name?.trim().toLowerCase());

            if (!categoryId) {
                throw new Error('Failed to resolve product category.');
            };

            const result = await createRunProduct({
                ...product,
                category_id: categoryId
            });

            created.productIds.push(result.id);

            products.push({
                id: result.id,
                name: product.name.trim(),
                category_id: categoryId,
                unit_price: product.unit_price,
                unit_cost: product.unit_cost,
                perishable: product.perishable,
                shelf_life: product.shelf_life ?? null
            });

            initialQtys.set(result.id, product.initial_quantity);
        };

        for (const rule of details.new_brain_rules) {
            const result = await createRunBrainRule(rule);

            created.brainRuleIds.push(result.id);

            brainRules.push({
                id: result.id,
                min_stock: rule.min_stock,
                close_to_expiry: rule.close_to_expiry,
                active: 1
            });
        };

        const runResult = await createRun(
            {
                duration: DEFAULT_DURATION,
                opening_inventory_budget: OPENING_INVENTORY_BUDGET,
                opening_operating_cash: OPENING_OPERATING_CASH
            },
            STATUSES.INITIALIZING
        );

        const runId = runResult.id;
        created.runId = runId;

        for (const product of products) {
            await createRunProductSnapshot(runId, {
                ...product,
                category_name: categoryNames.get(product.category_id)
            });
        };

        for (const customer of customers) {
            const preferredCategoryName = categoryNames.get(customer.preferred_category);

            if (!preferredCategoryName) {
                throw new Error(`Customer ${customer.id} references a missing category.`);
            };

            await createRunCustomerSnapshot(runId, {
                ...customer,
                preferred_category_name: preferredCategoryName
            });
        };

        for (const brainRule of brainRules) {
            await createRunBrainRuleSnapshot(runId, brainRule);
        };

        const { dayId } = await initializeDayZero(runId, products, initialQtys);

        created.dayId = dayId;

        const result = await updRunStatus(runId, STATUSES.READY);

        if (result.changes !== 1) {
            throw new Error('Failed to update run status.');
        };

        return res.status(201).json({
            message: 'Run initialized successfully.',
            run_id: runId,
            status: STATUSES.READY
        });
    } catch (err) {
        console.log(err);

        const cleanupErrors = await cleanupRun(created);

        if (cleanupErrors.length > 0) {
            console.error('Run cleanup encountered errors:', cleanupErrors);
        };

        return res.status(500).json({
            error: 'Failed to create run.',
            details: err.message
        });
    };
});

module.exports = {
    runRouter
};