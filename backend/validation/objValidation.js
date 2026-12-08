const {
    isValidDetails,
    isValidPositiveInteger,
    isNonNegativeInteger,
    isValidMoney,
    isValidAmount,
    isValidText,
    hasDuplicates,
    isBool,
    isValidVal
} = require('./validation');

const {
    CUST_TYPES,
    MISSION,
    ACTIVE_PERIOD,
    MOVEMENT_TYPES,
    REPLENISHMENT_STATUSES,
    MAX_PRODUCTS
} = require('../services/variables/variables');

const { productsDb } = require('../db/products');
const { customerDb } = require('../db/customers');
const { brainDb } = require('../db/brain');
const { dbAll } = require('../db/dbHandler');

const { round4 } = require('../services/calculations/valueFormats');

const isNullOrPositiveInt = (v) => v === null || isValidPositiveInteger(v);

const validateBrainRule = (details, requireActive = false) => {
    if (!isValidDetails(details)) {
        return 'Invalid brain rule details.';
    };

    const {
        min_stock,
        close_to_expiry,
        active
    } = details;

    if (!isNonNegativeInteger(min_stock)) {
        return 'Minimum stock must be a non-negative integer.';
    };

    if (!isNonNegativeInteger(close_to_expiry)) {
        return 'Close-to-expiry duration must be a non-negative integer.';
    };

    if (requireActive && !isBool(active)) {
        return 'Active must be either 0 or 1.';
    };

    if (active !== undefined && !isBool(active)) {
        return 'Active must be either 0 or 1.';
    };

    return null;
};

const validateCustomer = (details, requireActive = false) => {
    if (!isValidDetails(details)) {
        return 'Invalid customer details.';
    };

    const {
        type,
        shopping_mission,
        active_period,
        preferred_category,
        active
    } = details;

    if (!isValidVal(type, CUST_TYPES)) {
        return 'Invalid customer type.';
    };

    if (!isValidVal(shopping_mission, MISSION)) {
        return 'Invalid shopping mission.';
    };

    if (!isValidVal(active_period, ACTIVE_PERIOD)) {
        return 'Invalid active period.';
    };

    if (!isValidPositiveInteger(preferred_category)) {
        return 'Invalid preferred category ID.';
    };

    if (requireActive && !isBool(active)) {
        return 'Active must be either 0 or 1.';
    };

    if (active !== undefined && !isBool(active)) {
        return 'Active must be either 0 or 1.';
    };

    return null;
};

const validateDay = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid day details.';
    };

    if (!isNonNegativeInteger(d.day_num) || d.day_num > 60) {
        return 'Day number must be between 0 and 60.';
    };

    if (!isValidText(d.day_name)) {
        return 'Invalid day name.';
    };

    if (
        !isNonNegativeInteger(d.total_customers_visits) ||
        !isNonNegativeInteger(d.units_sold) ||
        !isNonNegativeInteger(d.total_transactions)
    ) {
        return 'Customer, unit and transaction counts must be non-negative integers.';
    };

    if (
        !isValidMoney(d.total_sales) ||
        !isValidMoney(d.cogs) ||
        !isValidMoney(d.write_off) ||
        !isValidMoney(d.closing_inv_val)
    ) {
        return 'Sales, COGS, write-off and closing inventory value must be non-negative amounts.';
    };

    if (!isValidAmount(d.gross_profit) || !isValidAmount(d.closing_cash)) {
        return 'Gross profit and closing cash must be valid amounts.';
    };

    if (round4(d.total_sales - d.cogs) !== round4(d.gross_profit)) {
        return 'Gross profit must equal total sales minus COGS.';
    };

    return null;
};

const validateTx = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid transaction details.';
    };

    if (!isValidText(d.timestamp)) {
        return 'Invalid timestamp.';
    };

    if (!isValidPositiveInteger(d.customer_id)) {
        return 'Invalid customer ID.';
    };

    if (!isValidMoney(d.total_price) || !isValidMoney(d.total_cogs)) {
        return 'Total price and total COGS must be non-negative amounts.';
    };

    return null;
};

const validateTxItem = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid transaction item details.';
    };

    if (
        !isValidPositiveInteger(d.lot_id) ||
        !isValidPositiveInteger(d.product_id)
    ) {
        return 'Invalid lot or product ID.';
    };

    if (!isValidPositiveInteger(d.qty)) {
        return 'Quantity must be a positive integer.';
    };

    if (
        !isValidMoney(d.unit_price) ||
        !isValidMoney(d.unit_cost) ||
        !isValidMoney(d.line_price) ||
        !isValidMoney(d.line_cogs)
    ) {
        return 'Prices, costs and line totals must be non-negative amounts.';
    };

    if (round4(d.qty * d.unit_price) !== round4(d.line_price)) {
        return 'Line price must equal quantity times unit price.';
    };

    if (round4(d.qty * d.unit_cost) !== round4(d.line_cogs)) {
        return 'Line COGS must equal quantity times unit cost.';
    };

    return null;
};

const validateInvLot = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid inventory lot details.';
    };

    if (!isValidPositiveInteger(d.product_id)) {
        return 'Invalid product ID.';
    };

    if (!isValidPositiveInteger(d.received_day_id)) {
        return 'Invalid received day ID.';
    };

    if (!isNullOrPositiveInt(d.expiry_day_num ?? null)) {
        return 'Expiry day must be null or a positive integer.';
    };

    if (!isValidPositiveInteger(d.qty_received)) {
        return 'Quantity received must be a positive integer.';
    };

    if (!isNonNegativeInteger(d.qty_received)) {
        return 'Quantity received must be non-negative integer.';
    };

    return null;
};

const validateInvMovement = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid inventory movement details.';
    };

    if (!isValidText(d.timestamp)) {
        return 'Invalid timestamp.';
    };

    if (!isValidPositiveInteger(d.product_id)) {
        return 'Invalid product ID.';
    };

    if (!isValidPositiveInteger(d.lot_id)) {
        return 'Invalid lot ID.';
    };

    if (!isValidVal(d.movement_type, MOVEMENT_TYPES)) {
        return 'Invalid movement type.';
    };

    if (!Number.isSafeInteger(d.qty_change) || d.qty_change === 0) {
        return 'Quantity change must be a non-zero integer.';
    };

    if (d.qty_change > 0) {
        return 'SOLD and EXPIRED movements must be negative.';
    };

    return null;
};

const validateInvSnapshot = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid inventory snapshot details.';
    };

    if (!isValidPositiveInteger(d.product_id)) {
        return 'Invalid product ID.';
    };

    if (!isNonNegativeInteger(d.closing_qty)) {
        return 'Closing quantity must be a non-negative integer.';
    };

    if (!isValidMoney(d.closing_val)) {
        return 'Closing value must be a non-negative amount.';
    };

    if (!isNonNegativeInteger(d.units_sold_today)) {
        return 'Units sold must be a non-negative integer.';
    };

    return null;
};

const validateReplenish = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid replenishment details.';
    };

    if (!isValidPositiveInteger(d.product_id)) {
        return 'Invalid product ID.';
    };

    if (!isValidPositiveInteger(d.expected_delivery_day_num)) {
        return 'Invalid expected delivery day.';
    };

    const actual = d.actual_delivery_day_id ?? null;

    if (!isNullOrPositiveInt(actual)) {
        return 'Actual delivery day must be null or a positive ID.';
    };

    if (!isValidMoney(d.total_cost)) {
        return 'Total cost must be a non-negative amount.';
    };

    if (!isValidPositiveInteger(d.qty_ordered)) {
        return 'Quantity ordered must be a positive integer.';
    };

    if (!isValidText(d.reason)) {
        return 'Invalid reason.';
    };

    if (!isValidVal(d.status, REPLENISHMENT_STATUSES)) {
        return 'Invalid status.';
    };

    if (!isValidMoney(d.deducted_cash)) {
        return 'Deducted cash must be a non-negative amount.';
    };

    if (d.status === REPLENISHMENT_STATUSES.ORDERED && actual !== null) {
        return 'ORDERED replenishments cannot have an actual delivery day.';
    };

    if (d.status === REPLENISHMENT_STATUSES.RECEIVED && actual === null) {
        return 'RECEIVED replenishments need an actual delivery day.';
    };

    return null;
};

const validateBrainEvent = (d) => {
    if (!isValidDetails(d)) {
        return 'Invalid brain event details.';
    };

    if (!isValidText(d.timestamp)) {
        return 'Invalid timestamp.';
    };

    if (!isNullOrPositiveInt(d.product_id ?? null)) {
        return 'Product ID must be null or a positive integer.';
    };

    if (!isValidText(d.event)) {
        return 'Invalid event.';
    };

    if (!isValidText(d.action)) {
        return 'Invalid action.';
    };

    return null;
};

const validateCategory = (details) => {
    if (!isValidDetails(details)) {
        return 'Invalid category details.';
    };

    if (!isValidText(details.name)) {
        return 'Invalid category name.';
    };

    return null;
};

const validateProduct = (details, requireActive = false) => {
    if (!isValidDetails(details)) {
        return 'Invalid product details.';
    };

    const {
        name,
        category_id,
        unit_price,
        unit_cost,
        perishable,
        shelf_life = null,
        active
    } = details;

    if (!isValidText(name)) {
        return 'Invalid product name.';
    };

    if (!isValidPositiveInteger(category_id)) {
        return 'Invalid category ID.';
    };

    if (!isValidMoney(unit_price)) {
        return 'Unit price must be a non-negative amount with at most 4 decimal places.';
    };

    if (!isValidMoney(unit_cost)) {
        return 'Unit cost must be a non-negative amount with at most 4 decimal places.';
    };

    if (!isBool(perishable)) {
        return 'Perishable must be either 0 or 1.';
    };

    if (perishable === 1) {
        if (!isValidPositiveInteger(shelf_life)) {
            return 'Perishable products must have a positive shelf life.';
        };
    } else if (shelf_life !== null) {
        return 'Non-perishable products must have a null shelf life.';
    };

    if (requireActive && !isBool(active)) {
        return 'Active must be either 0 or 1.';
    };

    if (active !== undefined && !isBool(active)) {
        return 'Active must be either 0 or 1.';
    };

    return null;
};

const validateRunSetup = (details) => {
    if (!isValidDetails(details)) {
        return 'Invalid run setup details.';
    };

    const {
        product_ids,
        initial_inventory,
        new_categories,
        new_products,
        brain_rule_ids,
        new_brain_rules
    } = details;

    if (
        !Array.isArray(product_ids) ||
        !Array.isArray(initial_inventory) ||
        !Array.isArray(new_categories) ||
        !Array.isArray(new_products) ||
        !Array.isArray(brain_rule_ids) ||
        !Array.isArray(new_brain_rules)
    ) {
        return 'All run setup fields must be arrays.';
    };

    if (
        product_ids.some(id => !isValidPositiveInteger(id)) ||
        hasDuplicates(product_ids)
    ) {
        return 'Invalid or duplicate product IDs.';
    };

    if (
        brain_rule_ids.length === 0 &&
        new_brain_rules.length === 0
    ) {
        return 'At least one brain rule is required.';
    };

    if (
        brain_rule_ids.some(id => !isValidPositiveInteger(id)) ||
        hasDuplicates(brain_rule_ids)
    ) {
        return 'Invalid or duplicate brain rule IDs.';
    };

    const totalProducts = product_ids.length + new_products.length;

    if (totalProducts === 0) {
        return 'At least one product is required.';
    };

    if (totalProducts > MAX_PRODUCTS) {
        return `Maximum of ${MAX_PRODUCTS} products reached.`;
    };

    const inventoryProductIds = initial_inventory.map(item => item?.product_id);

    if (
        initial_inventory.some(item =>
            !isValidDetails(item) ||
            !isValidPositiveInteger(item.product_id) ||
            !isNonNegativeInteger(item.quantity)
        ) ||
        hasDuplicates(inventoryProductIds)
    ) {
        return 'Invalid or duplicate initial inventory entries.';
    };

    if (
        new_categories.some(category =>
            !isValidDetails(category) ||
            !isValidText(category.name)
        )
    ) {
        return 'Invalid new category details.';
    };

    if (new_products.some(product => {
        if (!isValidDetails(product)) {
            return true;
        };

        if (
            !isValidText(product.name) ||
            !isValidMoney(product.unit_price) ||
            !isValidMoney(product.unit_cost) ||
            !isBool(product.perishable) ||
            !isNonNegativeInteger(product.initial_quantity)
        ) {
            return true;
        };

        if (product.perishable === 1) {
            if (!isValidPositiveInteger(product.shelf_life)) {
                return true;
            }
        } else if ((product.shelf_life ?? null) !== null) {
            return true;
        };

        const hasCategoryId = product.category_id !== undefined;
        const hasNewCategoryName = product.new_category_name !== undefined;

        if (hasCategoryId === hasNewCategoryName) {
            return true;
        };

        if (
            hasCategoryId &&
            !isValidPositiveInteger(product.category_id)
        ) {
            return true;
        };

        if (
            hasNewCategoryName &&
            !isValidText(product.new_category_name)
        ) {
            return true;
        };

        return false;
    })) {
        return 'Invalid new product details.';
    };

    if (new_brain_rules.some(rule =>
        !isValidDetails(rule) ||
        !isNonNegativeInteger(rule.min_stock) ||
        !isNonNegativeInteger(rule.close_to_expiry)
    )) {
        return 'Invalid new brain rule details.';
    };

    if (
        product_ids.length !== initial_inventory.length ||
        product_ids.some(id => !inventoryProductIds.includes(id)) ||
        inventoryProductIds.some(id => !product_ids.includes(id))
    ) {
        return 'Initial inventory must be provided for every selected existing product.';
    };

    const newCategoryNames = new_categories.map(category =>
        category.name.trim().toLowerCase()
    );

    if (hasDuplicates(newCategoryNames)) {
        return 'Duplicate new category names.';
    };

    const stagedCategoryNames = new Set(newCategoryNames);

    if (new_products.some(product =>
        product.new_category_name !== undefined &&
        !stagedCategoryNames.has(product.new_category_name.trim().toLowerCase())
    )) {
        return 'A new product references a category that is not (yet) existent.';
    };

    return null;
};

const validateRunRefs = async (details) => {
    const {
        product_ids,
        new_categories,
        new_products,
        brain_rule_ids
    } = details;

    let products = [];

    if (product_ids.length > 0) {
        const placeholders = product_ids.map(() => '?').join(', ');

        products = await dbAll(
            productsDb,
            `SELECT * FROM products
            WHERE id IN (${placeholders})
            AND active = 1`,
            product_ids
        );

        if (products.length !== product_ids.length) {
            return {
                error: 'One or more selected products do not exist or are inactive.'
            };
        }
    };

    const categories = await dbAll(
        productsDb,
        `SELECT * FROM categories`
    );

    const existingProductNames = new Set(
        (await dbAll(
            productsDb,
            `SELECT name FROM products`
        )).map(product => product.name.trim().toLowerCase())
    );

    if (new_products.some(product =>
        existingProductNames.has(product.name.trim().toLowerCase())
    )) {
        return {
            error: 'One or more new product names already exist.'
        };
    };

    const categoryNames = new Set(
        categories.map(category => category.name.trim().toLowerCase())
    );

    if (new_categories.some(category =>
        categoryNames.has(category.name.trim().toLowerCase())
    )) {
        return {
            error: 'One or more new category names already exist.'
        };
    };

    const existingIds = new Set(
        categories.map(category => category.id)
    );

    if (new_products.some(product =>
        product.category_id !== undefined &&
        !existingIds.has(product.category_id)
    )) {
        return {
            error: 'One or more new products reference a category that does not exist.'
        };
    };

    const newProductNames = new_products.map(product =>
        product.name.trim().toLowerCase()
    );

    if (hasDuplicates(newProductNames)) {
        return {
            error: 'One or more new product names already exist.'
        };
    };

    let brainRules = [];

    if (brain_rule_ids.length > 0) {
        const placeholders = brain_rule_ids.map(() => '?').join(', ');

        brainRules = await dbAll(
            brainDb,
            `SELECT * FROM brainRules
            WHERE id IN (${placeholders})
            AND active = 1`,
            brain_rule_ids
        );

        if (brainRules.length !== brain_rule_ids.length) {
            return {
                error: 'One or more selected brain rules do not exist or are inactive.'
            };
        }
    };

    const customers = await dbAll(
        customerDb,
        `SELECT * FROM customers WHERE active = 1`
    );

    if (customers.length === 0) {
        return {
            error: 'At least one active customer is required.'
        };
    };

    return {
        error: null,
        products,
        categories,
        customers,
        brainRules
    };
};

module.exports = {
    validateBrainEvent,
    validateBrainRule,
    validateCustomer,
    validateDay,
    validateInvLot,
    validateInvMovement,
    validateInvSnapshot,
    validateReplenish,
    validateTx,
    validateTxItem,
    validateCategory,
    validateProduct,
    validateRunSetup,
    validateRunRefs
};