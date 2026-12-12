const { dailiesDb } = require('../../db/dailyData');
const { dbGet } = require('../../db/dbHandler');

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
    getInvSnapshotsByRunAndDay,
    createInvSnapshot,
    removeFromLot,
    createReplenishment,
    getLotsCloseToExpiry,
    updateDay,
    saveUnmetDemand,
    getProductSalesByRunAndDayRange,
    getSlowMoverProductsByRun
} = require('../../services/fetches/dailies');

const {
    getRunProductById,
    getRunCustomers,
    getRunBrainRules
} = require('../../services/fetches/runs');

const {
    MOVEMENT_TYPES,
    BRAIN_ACTIONS,
    BRAIN_EVENTS,
    WEEKDAYS,
    SIM_START_WEEKDAY,
    MISSION,
    DELIVERY_DAYS,
    STOCK_STATUS,
    REPLENISHMENT_STATUSES,
    DEFAULT_DURATION,
    BRAIN_OUTCOME,
    MIN_OBV_DAYS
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
} = require('./generateTx');

const { prepareInventory } = require('../../services/helpers/basketHelper');

const { calcClosingInvVal } = require('../../services/calculations/invCalc');
const { calcPriceAndCogs } = require('../../services/calculations/basketCalc');

const PRODUCT_QTY = Object.freeze({
    [MISSION.URGENT_REPLENISHMENT]: [1, 4],
    [MISSION.MEAL_FOR_TONIGHT]: [1, 3],
    [MISSION.GRAB_AND_GO_MEAL]: [1, 2],
    [MISSION.QUICK_TOPUP]: [1, 3],
    [MISSION.IMPULSE_SNACK]: [1, 2]
});

const startDay = async (runId, dayNum) => {
    if (!Number.isInteger(dayNum) || dayNum < 1 || dayNum > DEFAULT_DURATION) {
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

    return {
        dayId: result.id,
        weekday,
        openingCash: previous.closing_cash
    };
};

const getTotalRemainingQty = async (runId, productId) => {
    const result = await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(remaining_qty), 0) AS total_qty
        FROM invLots
        WHERE run_id = ?
        AND product_id = ?`,
        [runId, productId]
    );

    return result.total_qty;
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
            product_id: product.product_id,
            received_day_id: dayId,
            expiry_day_num: product.shelf_life === null
                ? null
                : dayNum + product.shelf_life,
            qty_received: delivery.qty_ordered,
            remaining_qty: delivery.qty_ordered
        };

        const previousQty = await getTotalRemainingQty(
            runId,
            delivery.product_id
        );

        const newQty = previousQty + delivery.qty_ordered;

        const brainEvent = {
            timestamp: timestamp,
            product_id: delivery.product_id,
            event: BRAIN_EVENTS.RESTOCK,
            action: BRAIN_ACTIONS.RESTOCK,
            outcome_message: `${product.name} RESTOCKED: ${previousQty} -> ${newQty} UNITS`
        };

        await createInvLot(runId, lot);
        await receiveReplenishment(delivery.id, dayId);
        await createBrainEvent(dayId, brainEvent);
    }
};

const handleExpiry = async (runId, dayNum, dayId, getTimestamp) => {
    const expiries = await getInvLotsExpiringByDay(runId, dayNum);

    let totalWriteOff = 0;

    for (const expiry of expiries) {
        // Nothing left to expire.
        if (expiry.remaining_qty <= 0) {
            await expireInvLot(expiry.id);
            continue;
        };

        const timestamp = getTimestamp();

        const product = await getRunProductById(
            runId,
            expiry.product_id
        );

        if (!product) {
            throw new Error(
                `Product ${expiry.product_id} not found in run ${runId}.`
            );
        };

        const writeOffValue = product.unit_cost * expiry.remaining_qty;
        totalWriteOff += writeOffValue;

        const invMovement = {
            timestamp: timestamp,
            product_id: expiry.product_id,
            lot_id: expiry.id,
            movement_type: MOVEMENT_TYPES.EXPIRED,
            qty_change: -expiry.remaining_qty
        };

        const previousQty = await getTotalRemainingQty(
            runId,
            expiry.product_id
        );

        const newQty = previousQty - expiry.remaining_qty;

        const brainEvent = {
            timestamp: timestamp,
            product_id: expiry.product_id,
            event: BRAIN_EVENTS.SPOILAGE,
            action: BRAIN_ACTIONS.SPOILAGE,
            outcome_message: `${product.name} DISPOSED: ${previousQty} -> ${newQty} units`
        };

        await expireInvLot(expiry.id);
        await createInvMovement(dayId, invMovement);
        await createBrainEvent(dayId, brainEvent);
    };

    return totalWriteOff;
};

const genCusts = async (runId, dayName) => {
    const customers = await getRunCustomers(runId);

    const visitors = customers
        .filter(customer => {
            const shouldVisit = shouldCustomerVisit(customer, dayName);

            return shouldVisit;
        })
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
    let unmetDemand = [];

    for (const customer of customers) {
        let basket = [];

        const basketSize = getBasketSize(customer.shopping_mission);
        let suitableProducts = getSuitableProducts(customer, inv);

        let i = 0;

        while (i < basketSize && suitableProducts.length > 0) {
            const selected = selectRandomProduct(customer, suitableProducts);
            const qty = getProductQty(customer);

            const availableQty = selected.availableQty;
            const allocation = allocateStock(selected, qty);

            const unfulfilledQty = qty - allocation.allocatedQty;

            if (unfulfilledQty > 0) {
                unmetDemand.push({
                    customer_id: customer.id,
                    product_id: selected.product.product_id,
                    requested_qty: qty,
                    allocated_qty: allocation.allocatedQty,
                    unfulfilled_qty: unfulfilledQty,
                    available_qty: availableQty,
                    is_stockout: availableQty === 0
                });
            };

            if (allocation.allocatedQty > 0) {
                basket.push({
                    product_id: selected.product.product_id,
                    qty: allocation.allocatedQty,
                    allocations: allocation.allocations
                });
            };

            suitableProducts = suitableProducts.filter(
                item => item.product.product_id !== selected.product.product_id
            );

            i++;
        };

        allBaskets.push({
            customerId: customer.id,
            timestamp: customer.timestamp,
            basket: basket
        });
    };

    return {
        baskets: allBaskets,
        unmetDemand
    };
};

const genTx = async (runId, dayId, baskets) => {
    const txResults = {
        unitsSold: 0,
        totalTransactions: 0,
        totalSales: 0,
        cogs: 0
    };

    for (const basket of baskets) {
        if (basket.basket.length === 0) continue;

        const calculatedBasket = await calcPriceAndCogs(
            runId,
            basket.basket
        );

        let total_price = 0;
        let total_cogs = 0;

        for (const basketItem of calculatedBasket) {
            total_price += basketItem.line_price;
            total_cogs += basketItem.line_cogs;

            txResults.unitsSold += basketItem.qty;
        };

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

        txResults.totalTransactions++;
        txResults.totalSales += total_price;
        txResults.cogs += total_cogs;
    };

    return txResults;
};

const updInv = async (dayId, baskets) => {
    for (const basket of baskets) {
        for (const basketItem of basket.basket) {
            for (const invAllo of basketItem.allocations) {
                if (invAllo.qty <= 0) {
                    continue;
                };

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
                    movement_type: MOVEMENT_TYPES.SOLD,
                    qty_change: -invAllo.qty
                });
            }
        }
    }
};

const getOutstandingOrderQty = async (runId, productId) => {
    const result = await dbGet(
        dailiesDb,
        `SELECT COALESCE(SUM(r.qty_ordered), 0) AS outstanding_qty
        FROM replenishes r
        JOIN days d ON r.order_day_id = d.id
        WHERE d.run_id = ?
            AND r.product_id = ?
            AND r.status = ?`,
        [
            runId,
            productId,
            REPLENISHMENT_STATUSES.ORDERED
        ]
    );

    return result.outstanding_qty;
};

const checkStock = async (runId, dayId, dayNum, availableCash, unmetDemand, getTimestamp) => {
    const timestamp = getTimestamp();

    const invSnapshots = await getInvSnapshotsByRunAndDay(runId, dayNum);
    const brainRule = await getRunBrainRules(runId);

    console.log({
        slowMoverDays: brainRule.slow_mover_days,
        slowMoverCover: brainRule.slow_mover_cover
    });

    const slowMoverDays = brainRule.slow_mover_days;
    const slowMoverCover = brainRule.slow_mover_cover;

    const windowStart = Math.max(1, dayNum - slowMoverDays + 1);
    const observedDays = dayNum - windowStart + 1;

    const recentSales = await getProductSalesByRunAndDayRange(
        runId,
        windowStart,
        dayNum
    );

    const salesLookup = new Map(
        recentSales.map(sale => [
            sale.product_id,
            sale.units_sold
        ])
    );

    const minStock = brainRule.min_stock;
    const targetStock = brainRule.target_stock;
    const closeToExpiry = brainRule.close_to_expiry;

    let closingCash = availableCash;

    const stockouts = new Map();

    for (const demand of unmetDemand) {
        if (!demand.is_stockout) continue;

        if (!stockouts.has(demand.product_id)) {
            stockouts.set(demand.product_id, {
                occurrences: 0,
                unfulfilledUnits: 0
            });
        };

        const stockout = stockouts.get(demand.product_id);

        stockout.occurrences++;
        stockout.unfulfilledUnits += demand.unfulfilled_qty;
    };

    const replenishmentResults = new Map();

    const existingSlowMovers = await getSlowMoverProductsByRun(runId);

    const slowMoverIds = new Set(
        existingSlowMovers.map(item => item.product_id)
    );

    for (const inv of invSnapshots) {
        const product = await getRunProductById(runId, inv.product_id);

        if (!product) {
            throw new Error(`Product ${inv.product_id} not found.`);
        };

        const outstandingQty = await getOutstandingOrderQty(
            runId,
            inv.product_id
        );

        const inventoryPosition = inv.closing_qty + outstandingQty;

        const unitsSold = salesLookup.get(inv.product_id) || 0;
        const salesVelocity = unitsSold / observedDays;

        const stockCover = salesVelocity > 0
            ? inventoryPosition / salesVelocity
            : Infinity;

        const stockout = stockouts.get(inv.product_id);

        console.log({
            product: product.name,
            closingQty: inv.closing_qty,
            outstandingQty,
            inventoryPosition,
            unitsSold,
            observedDays,
            salesVelocity,
            stockCover,
            slowMoverCover,
            isStockout: !!stockout
        });

        if (stockout) {
            replenishmentResults.set(inv.product_id, {
                ...stockout,
                outstandingQty,
                qtyToOrder: 0,
                actualQty: 0
            });
        };

        let isSlowMover = false;

        if (
            dayNum >= MIN_OBV_DAYS &&
            !stockout &&
            inventoryPosition > 0
        ) {
            if (salesVelocity === 0 || stockCover > slowMoverCover) {
                isSlowMover = true;
            };
        };

        if (isSlowMover && !slowMoverIds.has(inv.product_id)) {
            const slowMoverEvent = {
                timestamp,
                product_id: product.product_id,
                event: BRAIN_EVENTS.SLOW_MOVER,
                action: BRAIN_ACTIONS.SLOW_MOVER,
                outcome_message:
                    `${product.name}: SALES VELOCITY ${salesVelocity.toFixed(2)} UNITS/DAY; ` +
                    `STOCK COVER ${salesVelocity > 0 ? stockCover.toFixed(1) : 'INFINITE'} DAYS; ` +
                    `EXISTING INVENTORY ${inventoryPosition} UNITS; ` +
                    `ADDITIONAL REPLENISHMENT SUSPENDED.`
            };

            await createBrainEvent(dayId, slowMoverEvent);

            slowMoverIds.add(inv.product_id);
        };

        // Check whether replenishment is required.
        if (inventoryPosition <= minStock) {
            const normalQtyToOrder = Math.max(
                0,
                targetStock - inventoryPosition
            );

            let qtyToOrder = normalQtyToOrder;

            // Suspend replenishment for slow-moving products.
            if (isSlowMover) {
                qtyToOrder = 0;
            };

            let actualQty = 0;

            if (qtyToOrder > 0 && product.unit_cost > 0) {
                const affordableQty = Math.floor(
                    closingCash / product.unit_cost
                );

                actualQty = Math.min(
                    qtyToOrder,
                    affordableQty
                );
            };

            if (actualQty > 0) {
                const totalCost = product.unit_cost * actualQty;

                const replenish = {
                    product_id: product.product_id,
                    expected_delivery_day_num: DELIVERY_DAYS + dayNum,
                    actual_delivery_day_id: null,
                    total_cost: totalCost,
                    qty_ordered: actualQty,
                    reason: STOCK_STATUS.LOW_STOCK,
                    status: REPLENISHMENT_STATUSES.ORDERED
                };

                await createReplenishment(dayId, replenish);

                closingCash -= totalCost;
            };

            let outcomeMessage = '';

            if (qtyToOrder === 0) {
                outcomeMessage = `NO ADDITIONAL ORDER REQUIRED.`;
            } else if (actualQty === qtyToOrder) {
                outcomeMessage = BRAIN_OUTCOME.FULL_ORDER(
                    product.name,
                    actualQty
                );
            } else if (actualQty > 0) {
                outcomeMessage = BRAIN_OUTCOME.PARTIAL_ORDER(
                    product.name,
                    actualQty,
                    qtyToOrder
                );
            } else {
                outcomeMessage = `REPLENISHMENT FAILED DUE TO INSUFFICIENT BALANCE.`;
            };

            const brainEvent = {
                timestamp,
                product_id: product.product_id,
                event: BRAIN_EVENTS.LOW_STOCK,
                action: BRAIN_ACTIONS.LOW_STOCK,
                outcome_message: outcomeMessage
            };

            await createBrainEvent(dayId, brainEvent);

            if (stockout) {
                const result = replenishmentResults.get(inv.product_id);

                result.qtyToOrder = qtyToOrder;
                result.actualQty = actualQty;
            };
        };
    };

    // Record stockout responses.
    for (const [productId, result] of replenishmentResults) {
        const product = await getRunProductById(runId, productId);

        if (!product) {
            throw new Error(`Product ${productId} not found.`);
        };

        let outcomeMessage = BRAIN_OUTCOME.STOCKOUT(product.name);

        if (result.outstandingQty > 0 && result.actualQty > 0) {
            outcomeMessage += ` ${result.outstandingQty} UNITS ALREADY ON ORDER; ${result.actualQty} ADDITIONAL UNITS ORDERED.`;
        } else if (result.outstandingQty > 0 && result.qtyToOrder > 0) {
            outcomeMessage += ` ${result.outstandingQty} UNITS ALREADY ON ORDER; ADDITIONAL ORDER FAILED DUE TO INSUFFICIENT CASH.`;
        } else if (result.outstandingQty > 0) {
            outcomeMessage += ` ${result.outstandingQty} UNITS ALREADY ON ORDER; NO ADDITIONAL ORDER REQUIRED.`;
        } else if (result.actualQty > 0) {
            outcomeMessage += ` ${result.actualQty} UNITS ORDERED FOLLOWING STOCKOUT.`;
        } else if (result.qtyToOrder > 0) {
            outcomeMessage += ` REPLENISHMENT FAILED DUE TO INSUFFICIENT CASH.`;
        } else {
            outcomeMessage += ` NO ADDITIONAL ORDER REQUIRED.`;
        };

        const brainEvent = {
            timestamp,
            product_id: productId,
            event: BRAIN_EVENTS.STOCKOUT,
            action: BRAIN_ACTIONS.STOCKOUT,
            outcome_message: outcomeMessage
        };

        await createBrainEvent(dayId, brainEvent);
    };

    // Check for products approaching expiry.
    const expiringLots = await getLotsCloseToExpiry(
        runId,
        dayNum,
        closeToExpiry
    );

    for (const lot of expiringLots) {
        const product = await getRunProductById(runId, lot.product_id);

        if (!product) {
            throw new Error(`Product ${lot.product_id} not found.`);
        };

        const daysUntilExpiry = lot.expiry_day_num - dayNum;

        const brainEvent = {
            timestamp,
            product_id: lot.product_id,
            event: BRAIN_EVENTS.CLOSE_TO_EXPIRY,
            action: BRAIN_ACTIONS.CLOSE_TO_EXPIRY,
            outcome_message: `${product.name}: ${lot.remaining_qty} UNITS EXPIRING IN ${daysUntilExpiry} DAY(S).`
        };

        await createBrainEvent(dayId, brainEvent);
    };

    return closingCash;
};

const runDay = async (runId, dayNum) => {
    const getTimestamp = createDailyTimestampGenerator();

    const { dayId, weekday, openingCash } = await startDay(runId, dayNum);

    await receiveDeliveries(runId, dayNum, dayId, getTimestamp);
    const writeOff = await handleExpiry(
        runId,
        dayNum,
        dayId,
        getTimestamp
    );

    const inv = await prepareInventory(runId, dayNum);

    const visitors = await genCusts(runId, weekday);
    
    const {
        baskets: customerBaskets,
        unmetDemand
    } = await genBaskets(visitors, inv);

    await saveUnmetDemand(dayId, unmetDemand);

    const txResults = await genTx(runId, dayId, customerBaskets);
    await updInv(dayId, customerBaskets);
 
    const closingInvVal = calcClosingInvVal(inv);

    const soldByProduct = new Map();

    for (const customer of customerBaskets) {
        for (const item of customer.basket) {
            const currentQty = soldByProduct.get(item.product_id) || 0;

            soldByProduct.set(
                item.product_id,
                currentQty + item.qty
            );
        };
    };

    for (const item of inv) {
        const productId = item.product.product_id;
        const closingQty = item.availableQty;

        await createInvSnapshot(dayId, {
            product_id: productId,
            closing_qty: closingQty,
            closing_val: closingQty * item.product.unit_cost,
            units_sold_today: soldByProduct.get(productId) || 0
        });
    };

    const availableCash = openingCash + txResults.totalSales;

    const closingCash = await checkStock(
        runId,
        dayId,
        dayNum,
        availableCash,
        unmetDemand,
        getTimestamp
    );

    const dailyResults = {
        total_customers_visits: visitors.length,
        units_sold: txResults.unitsSold,
        total_transactions: txResults.totalTransactions,
        total_sales: txResults.totalSales,
        cogs: txResults.cogs,
        gross_profit: txResults.totalSales - txResults.cogs,
        write_off: writeOff,
        closing_cash: closingCash,
        closing_inv_val: closingInvVal
    };

    await updateDay(dayId, dailyResults);
};

module.exports = {
    runDay
};