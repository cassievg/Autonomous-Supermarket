
const express = require('express');
const productRouter = express.Router();
const categoryRouter = express.Router();

const {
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
} = require('../services/fetches/products');

const { isValidId } = require('../validation/validation');

const {
    validateCategory,
    validateProduct
} = require('../validation/objValidation');
const { getDefaultCategories } = require('../db/seeding');

const isConstraintError = (err) => {
    return err && err.code === 'SQLITE_CONSTRAINT';
};

categoryRouter.get('/', async (req, res) => {
    try {
        const categories = await getCategories();

        return res.status(200).json(categories);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve categories.',
            details: err.message
        });
    };
});

categoryRouter.get('/default', async (req, res) => {
    try {
        const categories = getDefaultCategories();

        return res.status(200).json(categories);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve default categories.',
            details: err.message
        });
    };
});

categoryRouter.get('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({
            error: 'Invalid category ID.'
        });
    };

    try {
        const category = await getCategoryById(Number(id));

        if (!category) {
            return res.status(404).json({
                error: 'Category not found.'
            });
        };

        return res.status(200).json(category);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve category.',
            details: err.message
        });
    };
});

categoryRouter.post('/', async (req, res) => {
    const details = req.body;
    const validationError = validateCategory(details);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    };

    try {
        const result = await createCategory(details);

        return res.status(201).json({
            message: 'Category created successfully.',
            id: result.id
        });
    } catch (err) {
        if (isConstraintError(err)) {
            return res.status(409).json({
                error: 'Category name already exists.'
            });
        };

        return res.status(500).json({
            error: 'Failed to create category.',
            details: err.message
        });
    };
});

categoryRouter.put('/:id', async (req, res) => {
    const { id } = req.params;
    const details = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({
            error: 'Invalid category ID.'
        });
    };

    const validationError = validateCategory(details);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    };

    try {
        if (!(await categoryExists(Number(id)))) {
            return res.status(404).json({
                error: 'Category not found.'
            });
        };

        await updCategory(Number(id), details);

        return res.status(200).json({
            message: 'Category updated successfully.'
        });
    } catch (err) {
        if (isConstraintError(err)) {
            return res.status(409).json({
                error: 'Category name already exists.'
            });
        };

        return res.status(500).json({
            error: 'Failed to update category.',
            details: err.message
        });
    };
});

categoryRouter.delete('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({
            error: 'Invalid category ID.'
        });
    };

    try {
        if (!(await categoryExists(Number(id)))) {
            return res.status(404).json({
                error: 'Category not found.'
            });
        };

        if (await isCategoryUsed(Number(id))) {
            return res.status(409).json({
                error: 'Category is still used by products or customers.'
            });
        };

        await delCategory(Number(id));

        return res.status(200).json({
            message: 'Category deleted successfully.'
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to delete category.',
            details: err.message
        });
    };
});

productRouter.get('/', async (req, res) => {
    const { active } = req.query;

    if (active !== undefined && !['0', '1'].includes(active)) {
        return res.status(400).json({
            error: 'Active filter must be either 0 or 1.'
        });
    };

    try {
        const products = active === undefined
            ? await getProducts()
            : await getProductByActive(active);

        return res.status(200).json(products);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve products.',
            details: err.message
        });
    };
});

productRouter.get('/default', async (req, res) => {
    try {
        const products = await getDefaultProducts();

        return res.status(200).json(products);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve products.',
            details: err.message
        });
    };
});

productRouter.get('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({
            error: 'Invalid product ID.'
        });
    };

    try {
        const product = await getProductById(Number(id));

        if (!product) {
            return res.status(404).json({
                error: 'Product not found.'
            });
        };

        return res.status(200).json(product);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve product.',
            details: err.message
        });
    };
});

productRouter.post('/', async (req, res) => {
    const details = req.body;
    const validationError = validateProduct(details);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    };

    try {
        if (!(await categoryExists(details.category_id))) {
            return res.status(400).json({
                error: 'Category does not exist.'
            });
        };

        const result = await createProduct(details);

        return res.status(201).json({
            message: 'Product created successfully.',
            id: result.id
        });
    } catch (err) {
        if (isConstraintError(err)) {
            return res.status(409).json({
                error: 'Product name already exists.'
            });
        };

        return res.status(500).json({
            error: 'Failed to create product.',
            details: err.message
        });
    };
});

productRouter.put('/:id', async (req, res) => {
    const { id } = req.params;
    const details = req.body;

    if (!isValidId(id)) {
        return res.status(400).json({
            error: 'Invalid product ID.'
        });
    };

    const validationError = validateProduct(details, true);

    if (validationError) {
        return res.status(400).json({
            error: validationError
        });
    };

    try {
        if (!(await productExists(Number(id)))) {
            return res.status(404).json({
                error: 'Product not found.'
            });
        };

        if (!(await categoryExists(details.category_id))) {
            return res.status(400).json({
                error: 'Category does not exist.'
            });
        };

        await updProduct(Number(id), details);

        return res.status(200).json({
            message: 'Product updated successfully.'
        });
    } catch (err) {
        if (isConstraintError(err)) {
            return res.status(409).json({
                error: 'Product name already exists.'
            });
        };

        return res.status(500).json({
            error: 'Failed to update product.',
            details: err.message
        });
    };
});

productRouter.delete('/:id', async (req, res) => {
    const { id } = req.params;

    if (!isValidId(id)) {
        return res.status(400).json({
            error: 'Invalid product ID.'
        });
    };

    try {
        if (!(await productExists(Number(id)))) {
            return res.status(404).json({
                error: 'Product not found.'
            });
        };

        await delProduct(Number(id));

        return res.status(200).json({
            message: 'Product deactivated successfully.'
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to delete product.',
            details: err.message
        });
    };
});

module.exports = {
    productRouter,
    categoryRouter
};
