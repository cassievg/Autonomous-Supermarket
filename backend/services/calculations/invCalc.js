const calcOpenInvVal = (details, products) => {
    const invQtys = new Map(
        details.existing_products.map(item => [
            item.product_id,
            item.initial_quantity
        ])
    );

    const existingProductsVal = products.reduce((total, product) => {
        const qty = invQtys.get(product.id) ?? 0;

        return total + (product.unit_cost * qty);
    }, 0);

    const newProductsVal = details.new_products.reduce((total, product) => {
        return total + (
            product.unit_cost * product.initial_quantity
        );
    }, 0);

    return Math.round(
        (existingProductsVal + newProductsVal) * 10000
    ) / 10000;
};

const calcClosingInvVal = (inventory) => {
    const total = inventory.reduce((sum, item) => {
        return sum + (item.product.unit_cost * item.availableQty);
    }, 0);

    return Math.round(total * 10000) / 10000;
};

module.exports = {
    calcOpenInvVal,
    calcClosingInvVal
};