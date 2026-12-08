const { productsDb } = require('../../db/products');
const { customerDb } = require('../../db/customers');
const { dbGet, dbAll, dbRun } = require('../../db/dbHandler');

const getCategories = async () => {
    return await dbAll(
        productsDb,
        `SELECT * FROM categories ORDER BY name ASC`,
        []
    );
};

const getCategoryById = async (id) => {
    return await dbGet(
        productsDb,
        `SELECT * FROM categories WHERE id = ?`,
        [id]
    );
};

const categoryExists = async (id) => {
    const category = await getCategoryById(id);
    return !!category;
};

const isCategoryUsed = async (id) => {
    const product = await dbGet(
        productsDb,
        `SELECT id FROM products WHERE category_id = ?`,
        [id]
    );

    if (product) {
        return true;
    };

    const customer = await dbGet(
        customerDb,
        `SELECT id FROM customers WHERE preferred_category = ?`,
        [id]
    );

    return !!customer;
};

const createCategory = async (details) => {
    return await dbRun(
        productsDb,
        `INSERT INTO categories (name) VALUES (?)`,
        [details.name.trim()]
    );
};

const updCategory = async (id, details) => {
    return await dbRun(
        productsDb,
        `UPDATE categories SET name = ? WHERE id = ?`,
        [details.name.trim(), id]
    );
};

const delCategory = async (id) => {
    return await dbRun(
        productsDb,
        `DELETE FROM categories WHERE id = ?`,
        [id]
    );
};

const getProductByActive = async (active) => {
    return await dbAll(
        productsDb,
        `SELECT * FROM products WHERE active = ?`,
        [Number(active)]
    );
};

const getProducts = async () => {
    return await dbAll(
        productsDb,
        `SELECT * FROM products`,
        []
    );
};

const getProductById = async (id) => {
    return await dbGet(
        productsDb,
        `SELECT * FROM products WHERE id = ?`,
        [id]
    );
};

const productExists = async (id) => {
    const product = await getProductById(id);
    return !!product;
};

const createProduct = async (details) => {
    return await dbRun(
        productsDb,
        `INSERT INTO products (
            name,
            category_id,
            unit_price,
            unit_cost,
            perishable,
            shelf_life
        ) VALUES (?, ?, ?, ?, ?, ?)`,
        [
            details.name.trim(),
            details.category_id,
            details.unit_price,
            details.unit_cost,
            details.perishable,
            details.shelf_life ?? null
        ]
    );
};

const updProduct = async (id, details) => {
    return await dbRun(
        productsDb,
        `UPDATE products
        SET name = ?,
            category_id = ?,
            unit_price = ?,
            unit_cost = ?,
            perishable = ?,
            shelf_life = ?,
            active = ?
        WHERE id = ?`,
        [
            details.name.trim(),
            details.category_id,
            details.unit_price,
            details.unit_cost,
            details.perishable,
            details.shelf_life ?? null,
            Number(details.active),
            id
        ]
    );
};

const delProduct = async (id) => {
    return await dbRun(
        productsDb,
        `UPDATE products SET active = 0 WHERE id = ?`,
        [id]
    );
};

module.exports = {
    getCategories,
    getCategoryById,
    categoryExists,
    isCategoryUsed,
    createCategory,
    updCategory,
    delCategory,
    getProductByActive,
    getProducts,
    getProductById,
    productExists,
    createProduct,
    updProduct,
    delProduct
};