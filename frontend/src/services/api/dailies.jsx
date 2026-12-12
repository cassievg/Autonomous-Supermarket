import instance from "../../libs/request";

import { getCategoryById, getProductById } from "./products";

const getDefaultInventory = async () => {
    const res = await instance.get('/inventory/default');
    return res.data;
};

const getDefaultInventoryComplete = async () => {
    const inv = await getDefaultInventory();

    const res = await Promise.all(
        inv.map(async (invItem) => {
            const product = await getProductById(invItem.product_id);
            const category = await getCategoryById(product.category_id);

            return {
                product_id: product.id,
                name: product.name,
                category: category.name,
                unit_price: product.unit_price,
                unit_cost: product.unit_cost,
                perishable: product.perishable ? 'Yes' : 'No',
                shelf_life: product.shelf_life ?? 'N/A',
                quantity: invItem.quantity
            };
        })
    );

    return res;
};

export {
    getDefaultInventory,
    getDefaultInventoryComplete
};