const calcOpenInvVal = (details, products) => {
    const invQtys = new Map(
        details.initial_inventory.map(item => [
            item.product_id,
            item.quantity
        ])
    );

    const existingProductsVal = products.reduce((total, product) => {
        const qty = invQtys.get(product.id) ?? 0;

        return total + (product.unit_cost * qty);
    }, 0);

    const newProductsVal = details.new_products.reduce((total, product) => {
        return total + (product.unit_cost * product.initial_quantity);
    }, 0);

    return Math.round((existingProductsVal + newProductsVal) * 10000) / 10000;
};

module.exports = {
    calcOpenInvVal
};