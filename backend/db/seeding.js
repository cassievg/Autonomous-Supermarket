const fs = require('fs/promises');
const path = require('path');

const { dbGet } = require('./dbHandler');

const { productsDb } = require('./products');
const { brainDb } = require('./brain');
const { customerDb } = require('./customers');

const { createBrainRule } = require('../services/fetches/brainRules');
const { createCategory, createProduct } = require('../services/fetches/products');
const { createCustomer } = require('../services/fetches/customers');

const loadJson = async (fileName) => {
    const filePath = path.join(__dirname, '../data', fileName);
    const raw = await fs.readFile(filePath, 'utf-8');

    return JSON.parse(raw);
};

const seedBrainRules = async () => {
    const existing = await dbGet(
        brainDb,
        `SELECT COUNT(*) AS count FROM brainRules`,
        []
    );

    if (existing.count > 0) return;

    const rules = await loadJson('defaultBrainRule.json');

    for (const rule of rules) {
        await createBrainRule(rule);
    };
};

const seedCategories = async () => {
    const existing = await dbGet(
        productsDb,
        `SELECT COUNT(*) AS count FROM categories`,
        []
    );

    if (existing.count > 0) return;

    const categories = await loadJson('defaultCategories.json');

    for (const category of categories) {
        await createCategory(category);
    };
};

const seedCustomers = async () => {
    const existing = await dbGet(
        customerDb,
        `SELECT COUNT(*) AS count FROM customers`,
        []
    );

    if (existing.count > 0) return;

    const customers = await loadJson('defaultCustomers.json');

    for (const customer of customers) {
        await createCustomer(customer);
    };
};

const seedProducts = async () => {
    const existing = await dbGet(
        productsDb,
        `SELECT COUNT(*) AS count FROM products`,
        []
    );

    if (existing.count > 0) return;

    const products = await loadJson('defaultProducts.json');

    for (const product of products) {
        await createProduct(product);
    };
};

const getDefaultInventory = async () => {
    return await loadJson('defaultInv.json');
};

const getDefaultBrainRules = async () => {
    return await loadJson('defaultBrainRules.json');
};

const getDefaultCategories = async () => {
    return await loadJson('defaultCategories.json');
};

const getDefaultCustomers = async () => {
    return await loadJson('defaultCustomers.json');
};

module.exports = {
    seedBrainRules,
    seedCategories,
    seedCustomers,
    seedProducts,
    getDefaultInventory,
    getDefaultBrainRules,
    getDefaultCategories,
    getDefaultCustomers
};