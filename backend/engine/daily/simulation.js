const { runDay } = require('./runDay');

const {
    createRun,
    updRunStatus,
    createRunProduct,
    createRunProductSnapshot,
    createRunCustomerSnapshot,
    createRunBrainRuleSnapshot,
    initializeDayZero,
    getRunCustomers,
    getRunProducts
} = require('../../services/fetches/runs');

const {
    validateRunSetup,
    validateRunRefs
} = require('../../validation/objValidation');

const { DEFAULT_DURATION, OPENING_INVENTORY_BUDGET, OPENING_OPERATING_CASH, STATUSES } = require('../../services/variables/variables');

const createNewProducts = async (newProducts, categories) => {
    const products = [];

    for (const details of newProducts) {
        const result = await createRunProduct(details);

        const category = categories.find(
            category => category.id === details.category_id
        );

        products.push({
            ...details,
            id: result.id,
            category_name: category.name
        });
    };

    return products;
};

const initCustomers = async (runId, customers) => {
    for (const customer of customers) {
        await createRunCustomerSnapshot(runId, customer);
    };
};

const initProducts = async (runId, products) => {
    for (const product of products) {
        await createRunProductSnapshot(runId, product);
    };
};

const buildInitialQtys = (existingProducts, newProducts, details) => {
    const initialQtys = new Map();

    for (const product of existingProducts) {
        const item = details.existing_products.find(
            item => item.product_id === product.id
        );

        initialQtys.set(product.id, item.initial_quantity);
    };

    for (let i = 0; i < newProducts.length; i++) {
        initialQtys.set(
            newProducts[i].id,
            details.new_products[i].initial_quantity
        );
    };

    return initialQtys;
};

const initSim = async (details) => {
    const setupError = validateRunSetup(details);

    if (setupError) {
        throw new Error(setupError);
    };

    const refs = await validateRunRefs(details);

    if (refs.error) {
        throw new Error(refs.error);
    };

    const runConfig = {
        duration: DEFAULT_DURATION,
        opening_inventory_budget: OPENING_INVENTORY_BUDGET,
        opening_operating_cash: OPENING_OPERATING_CASH
    };

    const run = await createRun(runConfig);

    const newProducts = await createNewProducts(
        details.new_products,
        refs.categories
    );

    const products = [
        ...refs.products,
        ...newProducts
    ];

    await initProducts(run.id, products);

    await initCustomers(run.id, refs.customers);

    if (refs.brainRule) {
        await createRunBrainRuleSnapshot(run.id, refs.brainRule);
    };

    const initialQtys = buildInitialQtys(
        refs.products,
        newProducts,
        details
    );

    await initializeDayZero(run.id, products, initialQtys);

    await updRunStatus(run.id, STATUSES.READY);

    return run.id;
};

const startSimulation = async (runId) => {
    const [customers, products] = await Promise.all([
        getRunCustomers(runId),
        getRunProducts(runId)
    ]);

    const productLookup = new Map(
        products.map(product => [
            product.product_id,
            product
        ])
    );

    let day = 1;
    let completedDays = 0;

    while (day <= DEFAULT_DURATION) {
        await runDay(runId, day, customers, productLookup);

        completedDays++;
        day++;
    };

    return completedDays;
};

module.exports = {
    initSim,
    startSimulation
};