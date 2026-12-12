import instance from "../../libs/request";

import { getCategories } from "./products";

const getRuns = async () => {
    const res = await instance.get('/runs/');
    return res.data;
};

const getRunById = async (id) => {
    const res = await instance.get(`/runs/${id}`);
    return res.data;
};

const getRunReport = async (id) => {
    const res = await instance.get(`/runs/${id}/report`);
    return res.data;
};

const createRun = async (config) => {
    const res = await instance.post('/runs/', config);
    return res.data;
};

const runSim = async (inventory, rule) => {
    const existing_products = [];
    const new_products = [];

    for (const invItem of inventory) {
        if (invItem.isNew) {
            new_products.push({
                name: invItem.name,
                category_id: invItem.category_ref_id,
                unit_price: Number(invItem.unit_price),
                unit_cost: Number(invItem.unit_cost),
                perishable: invItem.perishable === 'Yes' ? 1 : 0,
                shelf_life: invItem.perishable === 'Yes'
                    ? Number(invItem.shelf_life)
                    : null,
                initial_quantity: Number(invItem.quantity)
            });
        } else {
            existing_products.push({
                product_id: Number(invItem.product_id),
                initial_quantity: Number(invItem.quantity)
            });
        };
    };

    const details = {
        existing_products,
        new_products,
        brain_rule_id: rule.id ?? 1
    };

    return await createRun(details);
};

const startRun = async (id) => {
    const res = await instance.post(`/runs/${id}/start`);
    return res.data;
};

export {
    getRuns,
    getRunById,
    getRunReport,
    runSim,
    startRun
};