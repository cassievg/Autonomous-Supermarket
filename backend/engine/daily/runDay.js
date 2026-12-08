const {
    getReplenishmentsByDeliveryDay,
    createInvLot,
    getDayId,
    getDayByRunAndNum,
    getInvLotsExpiringByDay,
    createInvMovement,
    createBrainEvent,
    receiveReplenishment,
    expireInvLot,
    createDay,
    createTransaction,
    createTransactionItem,
    getInvSnapshotsByRun,
    getInvSnapshotsByRunAndDay,
    removeFromLot
} = require('../../services/fetches/dailies');

const { getRunProductById, getRunCustomers } = require('../../services/fetches/runs');

const {
    MOVEMENT_TYPE,
    BRAIN_ACTIONS,
    BRAIN_EVENTS,
    WEEKDAYS,
    SIM_START_WEEKDAY,
    MISSION,
    MOVEMENT_TYPES
} = require('../../services/variables/variables');

const {
    createDailyTimestampGenerator,
    getArrivalTime
} = require('../../services/helpers/timeHelpers');

const { shouldCustomerVisit } = require('../../services/gens/customerBehaviour');

const {
    allocateStock,
    getSuitableProducts,
    selectRandomProduct,
    getBasketSize
} = require('./generateTx')

const { prepareInventory } = require('../../services/helpers/basketHelper');

const { round4 } = require('../../services/calculations/valueFormats');
const { calcPriceAndCogs } = require('../../services/calculations/basketCalc');

const PRODUCT_QTY = Object.freeze({
    [MISSION.URGENT_REPLENISHMENT]: [1, 4],
    [MISSION.MEAL_FOR_TONIGHT]: [1, 3],
    [MISSION.GRAB_AND_GO_MEAL]: [1, 2],
    [MISSION.QUICK_TOPUP]: [1, 3],
    [MISSION.IMPULSE_SNACK]: [1, 2]
});

const startDay = async (runId, dayNum) => {
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > 60) {
        throw new Error('Invalid simulation day.');
    };

    if (await getDayId(runId, dayNum)) {
        throw new Error(`Day ${dayNum} already exists for run ${runId}.`);
    };

    const previous = await getDayByRunAndNum(runId, dayNum - 1);

    if (!previous) {
        throw new Error(`Day ${dayNum - 1} must exist before day ${dayNum}.`);
    };

    const weekday = WEEKDAYS[
        (SIM_START_WEEKDAY + dayNum - 1) % 7
    ];

    const result = await createDay({
        run_id: runId,
        day_num: dayNum,
        day_name: weekday,
        total_customers_visits: 0,
        units_sold: 0,
        total_transactions: 0,
        total_sales: 0,
        cogs: 0,
        gross_profit: 0,
        write_off: 0,
        closing_cash: previous.closing_cash,
        closing_inv_val: previous.closing_inv_val
    });

    return { dayId: result.id, weekday };
};

const receiveDeliveries = async (runId, dayNum, dayId, getTimestamp) => {
    const deliveries = await getReplenishmentsByDeliveryDay(runId, dayNum);

    for (const delivery of deliveries) {
        if (delivery.status === 'RECEIVED') continue;

        const timestamp = getTimestamp();

        const product = await getRunProductById(runId, delivery.product_id);

        if (!product) {
            throw new Error(
                `Product ${delivery.product_id} not found in run ${runId}.`
            );
        }

        const lot = {
            product_id: product.id,
            received_day_id: dayId,
            expiry_day_num: product.shelf_life === null
                ? null
                : dayNum + product.shelf_life,
            qty_received: delivery.qty_ordered,
            remaining_qty: delivery.qty_ordered
        };

        const brainEvent = {
            timestamp: timestamp,
            product_id: delivery.product_id,
            event: BRAIN_EVENTS.RESTOCK,
            action: BRAIN_ACTIONS.RESTOCK
        };

        await createInvLot(runId, lot);
        await receiveReplenishment(delivery.id, dayId);
        await createBrainEvent(dayId, brainEvent);
    }
};

const handleExpiry = async (runId, dayNum, dayId, getTimestamp) => {
    const expiries = await getInvLotsExpiringByDay(runId, dayNum);

    for (const expiry of expiries) {
        const timestamp = getTimestamp();

        const invMovement = {
            timestamp: timestamp,
            product_id: expiry.product_id,
            lot_id: expiry.id,
            movement_type: MOVEMENT_TYPE.EXPIRED,
            qty_change: -expiry.remaining_qty
        };

        const brainEvent = {
            timestamp: timestamp,
            product_id: expiry.product_id,
            event: BRAIN_EVENTS.SPOILAGE,
            action: BRAIN_ACTIONS.SPOILAGE
        };

        await expireInvLot(expiry.id);
        await createInvMovement(dayId, invMovement);
        await createBrainEvent(dayId, brainEvent);
    };
};

const genCusts = async (runId, dayName) => {
    const customers = await getRunCustomers(runId);

    const visitors = customers
        .filter(customer => shouldCustomerVisit(customer, dayName))
        .map(customer => ({
            ...customer,
            timestamp: getArrivalTime(customer.active_period)
        }));

    return visitors.sort((a, b) =>
        a.timestamp.localeCompare(b.timestamp)
    );
};

const getProductQty = (customer) => {
    const range = PRODUCT_QTY[customer.shopping_mission];

    if (!range) {
        throw new Error(`Unknown shopping mission: ${customer.shopping_mission}`);
    }

    const [min, max] = range;

    return Math.floor(Math.random() * (max - min + 1)) + min;
};

const genBaskets = async (customers, inv) => {
    let allBaskets = [];

    for (const customer of customers) {
        let basket = [];

        const basketSize = getBasketSize(customer.shopping_mission);
        let suitableProducts = getSuitableProducts(customer, inv);

        let i = 0;

        while (i < basketSize && suitableProducts.length > 0) {
            const selected = selectRandomProduct(customer, suitableProducts);
            const qty = getProductQty(customer);

            const allocation = allocateStock(selected, qty);

            if (allocation.allocatedQty > 0) {
                basket.push({
                    product_id: selected.product.product_id,
                    qty: allocation.allocatedQty,
                    allocations: allocation.allocations
                });
            }

            suitableProducts = suitableProducts.filter(
                item => item.product.product_id !== selected.product.product_id
            );

            i++;
        }

        allBaskets.push({
            customerId: customer.id,
            timestamp: customer.timestamp,
            basket: basket
        });
    }

    return allBaskets;
};

const genTx = async (dayId, baskets) => {
    for (const basket of baskets) {
        if (basket.basket.length === 0) continue;

        const calculatedBasket = await calcPriceAndCogs(
            basket.runId,
            basket.basket
        );

        let total_price = 0;
        let total_cogs = 0;

        for (const basketItem of calculatedBasket) {
            total_price += basketItem.line_price;
            total_cogs += basketItem.line_cogs;
        }

        const tx = await createTransaction(dayId, {
            day_id: dayId,
            timestamp: basket.timestamp,
            customer_id: basket.customerId,
            total_price,
            total_cogs
        });

        const txId = tx.id;

        for (const basketItem of calculatedBasket) {
            for (const allocation of basketItem.allocations) {
                await createTransactionItem(txId, {
                    lot_id: allocation.lot_id,
                    product_id: basketItem.product_id,
                    qty: allocation.qty,
                    unit_price: basketItem.unit_price,
                    unit_cost: basketItem.unit_cost,
                    line_price: basketItem.unit_price * allocation.qty,
                    line_cogs: basketItem.unit_cost * allocation.qty
                });
            };
        };
    };
};

const updInv = async (dayId, baskets) => {
    for (const basket of baskets) {
        for (const basketItem of basket.basket) {
            for (const invAllo of basketItem.allocations) {
                const result = await removeFromLot(
                    invAllo.lot_id,
                    invAllo.qty
                );

                if (result.changes !== 1) {
                    throw new Error(
                        `Unable to deduct stock from lot ${invAllo.lot_id}.`
                    );
                }

                await createInvMovement(dayId, {
                    timestamp: basket.timestamp,
                    product_id: basketItem.product_id,
                    lot_id: invAllo.lot_id,
                    movement_type: MOVEMENT_TYPE.SOLD,
                    qty_change: -invAllo.qty
                });
            }
        }
    }
};

const runDay = async (runId, dayNum) => {
    const getTimestamp = createDailyTimestampGenerator();

    const { dayId, weekday } = await startDay(runId, dayNum);

    await receiveDeliveries(runId, dayNum, dayId, getTimestamp);
    await handleExpiry(runId, dayNum, dayId, getTimestamp);

    const inv = await prepareInventory(runId, dayNum);

    const visitors = await genCusts(runId, weekday);
    const customerBaskets = await genBaskets(visitors, inv);

    await genTx(dayId, customerBaskets);
    await updInv(dayId, customerBaskets);

    //finance calcs

    //brain revs

    //day results
};

module.exports = {
    runDay,
    genBaskets,
    removeFromLot
};