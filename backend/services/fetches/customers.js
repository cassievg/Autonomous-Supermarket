const { customerDb } = require('../../db/customers');
const { dbGet, dbAll, dbRun } = require('../../db/dbHandler');

const getCustomerByActive = async (active) => {
    return await dbAll(
        customerDb,
        `SELECT * FROM customers WHERE active = ?`,
        [Number(active)]
    );
};

const getCustomers = async () => {
    return await dbAll(
        customerDb,
        `SELECT * FROM customers`,
        []
    );
};

const getCustomerById = async (id) => {
    return await dbGet(
        customerDb,
        `SELECT * FROM customers WHERE id = ?`,
        [id]
    );
};

const customerExists = async (id) => {
    const customer = await getCustomerById(id);
    return !!customer;
};

const createCustomer = async (details) => {
    const type = details?.type?.trim();
    const shoppingMission = details?.shopping_mission?.trim();
    const activePeriod = details?.active_period?.trim();
    const preferredCategory = details?.preferred_category;

    if (!type || !shoppingMission || !activePeriod || preferredCategory == null) {
        throw new Error(`Invalid customer details: ${JSON.stringify(details)}`);
    }

    return await dbRun(
        customerDb,
        `INSERT INTO customers (
            type,
            shopping_mission,
            active_period,
            preferred_category
        ) VALUES (?, ?, ?, ?)`,
        [
            type,
            shoppingMission,
            activePeriod,
            preferredCategory
        ]
    );
};

const updCustomer = async (id, details) => {
    return await dbRun(
        customerDb,
        `UPDATE customers
        SET type = ?,
            shopping_mission = ?,
            active_period = ?,
            preferred_category = ?,
            active = ?
        WHERE id = ?`,
        [
            details.type,
            details.shopping_mission,
            details.active_period,
            details.preferred_category,
            Number(details.active),
            id
        ]
    );
};

const delCustomer = async (id) => {
    return await dbRun(
        customerDb,
        `UPDATE customers SET active = 0 WHERE id = ?`,
        [id]
    );
};

module.exports = {
    getCustomerByActive,
    getCustomers,
    getCustomerById,
    customerExists,
    createCustomer,
    updCustomer,
    delCustomer
};