const { getRunProductById } = require("../fetches/runs")

const calcPriceAndCogs = (basket, productLookup) => {
    let basketCalcRes = [];

    for (const basketItem of basket) {
        const product = productLookup.get(basketItem.product_id);

        if (!product) {
            throw new Error(
                `Product ${basketItem.product_id} not found in run products.`
            );
        }

        const line_cogs = product.unit_cost * basketItem.qty;
        const line_price = product.unit_price * basketItem.qty;

        basketCalcRes.push({
            ...basketItem,
            unit_price: product.unit_price,
            unit_cost: product.unit_cost,
            line_cogs,
            line_price
        });
    }

    return basketCalcRes;
};

module.exports = {
    calcPriceAndCogs
};