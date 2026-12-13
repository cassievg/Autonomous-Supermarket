const {
    MISSION_CATEGORIES,
    BASKET_SIZE
} = require('../../services/variables/variables');

const allocateStock = (productInventory, requestedQty) => {
    let remainingToAllocate = requestedQty;
    const allocations = [];

    for (const lot of productInventory.lots) {
        if (remainingToAllocate <= 0) break;

        const allocatedQty = Math.min(
            lot.remaining_qty,
            remainingToAllocate
        );

        if (allocatedQty > 0) {
            allocations.push({
                lot_id: lot.id,
                product_id: lot.product_id,
                qty: allocatedQty
            });

            lot.remaining_qty -= allocatedQty;
            productInventory.availableQty -= allocatedQty;

            remainingToAllocate -= allocatedQty;
        }
    }

    return {
        allocatedQty: requestedQty - remainingToAllocate,
        allocations
    };
};

const getSuitableProducts = (customer, inventory) => {
    const suitableCategories =
        MISSION_CATEGORIES[customer.shopping_mission];

    if (!suitableCategories) {
        throw new Error(
            `Unknown shopping mission: ${customer.shopping_mission}`
        );
    }

    return inventory.filter(item =>
        suitableCategories.includes(item.product.category_name) ||
        item.product.category_name === customer.preferred_category_name
    );
};

const selectRandomProduct = (customer, suitableProducts) => {
    if (suitableProducts.length === 0) {
        return null;
    }

    const weightedProducts = suitableProducts.map(item => ({
        item,
        weight: item.product.category_name === customer.preferred_category_name
            ? 3
            : 1
    }));

    const totalWeight = weightedProducts.reduce(
        (total, entry) => total + entry.weight,
        0
    );

    let random = Math.random() * totalWeight;

    for (const entry of weightedProducts) {
        random -= entry.weight;

        if (random < 0) {
            return entry.item;
        }
    }

    return weightedProducts[weightedProducts.length - 1].item;
};

const getBasketSize = (mission) => {
    const range = BASKET_SIZE[mission];

    if (!range) {
        throw new Error(`Unknown shopping mission: ${mission}`);
    }

    const [min, max] = range;

    return Math.floor(Math.random() * (max - min + 1)) + min;
};

module.exports = {
    allocateStock,
    getSuitableProducts,
    selectRandomProduct,
    getBasketSize
};