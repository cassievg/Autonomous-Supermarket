const { getInvLotsByRun } = require("../fetches/dailies");
const { getRunProducts } = require("../fetches/runs");

const prepareInventory = async (runId, dayNum) => {
    const products = await getRunProducts(runId);
    const lots = await getInvLotsByRun(runId);

    return products.map(product => {
        const productLots = lots
            .filter(lot =>
                lot.product_id === product.product_id &&
                lot.remaining_qty > 0 &&
                (
                    lot.expiry_day_num === null ||
                    lot.expiry_day_num > dayNum
                )
            )
            .sort((a, b) => {
                if (a.expiry_day_num === null) return 1;
                if (b.expiry_day_num === null) return -1;

                return a.expiry_day_num - b.expiry_day_num;
            });

        return {
            product,
            availableQty: productLots.reduce(
                (total, lot) => total + lot.remaining_qty,
                0
            ),
            lots: productLots
        };
    });
};

module.exports = {
    prepareInventory
};