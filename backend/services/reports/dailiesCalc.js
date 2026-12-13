const {
    getDayByRunAndNum,
    getDayByRunAndNum: getPreviousDay,
    getTransactionsByRunAndDay,
    getInvSnapshotsByRunAndDay,
    getInvMovementsByRunAndDay,
    getReplenishmentsByOrderDay,
    getReplenishmentsByDeliveryDay,
    getBrainEventsByRunAndDay,
    getRevenueByRunAndDay,
    getCogsByRunAndDay,
    getUnmetDemandByRunAndDay
} = require('../fetches/dailies');

const { getRunProducts } = require('../fetches/runs');

const getDailyBusinessActivity = async (runId, dayNum) => {
    const day = await getDayByRunAndNum(runId, dayNum);

    if (!day) {
        return null;
    }

    const [transactions, revenue, cogs] = await Promise.all([
        getTransactionsByRunAndDay(runId, dayNum),
        getRevenueByRunAndDay(runId, dayNum),
        getCogsByRunAndDay(runId, dayNum)
    ]);

    return {
        day_num: day.day_num,
        day_name: day.day_name,
        customers: day.total_customers_visits,
        transactions: day.total_transactions,
        units_sold: day.units_sold,
        revenue: revenue.total_revenue,
        cogs: cogs.total_cogs,
        gross_profit: day.gross_profit,
        transaction_details: transactions
    };
};

const getDailyInventoryMovements = async (runId, dayNum) => {
    const [openingSnapshots, closingSnapshots, movements] = await Promise.all([
        getInvSnapshotsByRunAndDay(runId, dayNum - 1),
        getInvSnapshotsByRunAndDay(runId, dayNum),
        getInvMovementsByRunAndDay(runId, dayNum)
    ]);

    const openingQty = openingSnapshots.reduce(
        (total, item) => total + item.closing_qty,
        0
    );

    const closingQty = closingSnapshots.reduce(
        (total, item) => total + item.closing_qty,
        0
    );

    const receivedQty = movements
        .filter(item => item.movement_type === 'RECEIVED')
        .reduce((total, item) => total + item.qty_change, 0);

    const soldQty = movements
        .filter(item => item.movement_type === 'SOLD')
        .reduce((total, item) => total + Math.abs(item.qty_change), 0);

    const expiredQty = movements
        .filter(item => item.movement_type === 'EXPIRED')
        .reduce((total, item) => total + Math.abs(item.qty_change), 0);

    return {
        opening_qty: openingQty,
        received_qty: receivedQty,
        sold_qty: soldQty,
        expired_qty: expiredQty,
        closing_qty: closingQty,
        movements
    };
};

const getDailyReplenishment = async (runId, dayNum) => {
    const [orders, deliveries] = await Promise.all([
        getReplenishmentsByOrderDay(runId, dayNum),
        getReplenishmentsByDeliveryDay(runId, dayNum)
    ]);

    const totalOrdered = orders.reduce(
        (total, item) => total + item.qty_ordered,
        0
    );

    const totalReceived = deliveries
        .filter(item => item.status === 'RECEIVED')
        .reduce((total, item) => total + item.qty_ordered, 0);

    const totalSpending = orders.reduce(
        (total, item) => total + item.total_cost,
        0
    );

    return {
        orders,
        deliveries,
        total_orders: orders.length,
        total_ordered: totalOrdered,
        total_received: totalReceived,
        total_spending: totalSpending,
        pending_orders: orders.filter(item => item.status !== 'RECEIVED')
    };
};

const getDailyBrainActivity = async (runId, dayNum) => {
    const events = await getBrainEventsByRunAndDay(runId, dayNum);

    const summary = {};

    for (const event of events) {
        summary[event.event] = (summary[event.event] || 0) + 1;
    }

    return {
        total_events: events.length,
        summary,
        events
    };
};

const getDailyUnmetDemand = async (runId, dayNum) => {
    const records = await getUnmetDemandByRunAndDay(runId, dayNum);

    return {
        total_requests: records.length,
        requested_qty: records.reduce(
            (total, item) => total + item.requested_qty,
            0
        ),
        allocated_qty: records.reduce(
            (total, item) => total + item.allocated_qty,
            0
        ),
        unfulfilled_qty: records.reduce(
            (total, item) => total + item.unfulfilled_qty,
            0
        ),
        records
    };
};

const getDailyFinancialPosition = async (runId, dayNum) => {
    const [day, previousDay] = await Promise.all([
        getDayByRunAndNum(runId, dayNum),
        getDayByRunAndNum(runId, dayNum - 1)
    ]);

    if (!day || !previousDay) {
        return null;
    }

    const [revenue, replenishment] = await Promise.all([
        getRevenueByRunAndDay(runId, dayNum),
        getReplenishmentsByOrderDay(runId, dayNum)
    ]);

    const replenishmentSpending = replenishment.reduce(
        (total, item) => total + item.total_cost,
        0
    );

    return {
        opening_cash: previousDay.closing_cash,
        sales: revenue.total_revenue,
        replenishment_spending: replenishmentSpending,
        closing_cash: day.closing_cash,
        opening_inventory_value: previousDay.closing_inv_val,
        closing_inventory_value: day.closing_inv_val
    };
};

const getDailyReport = async (runId, dayNum) => {
    const day = await getDayByRunAndNum(runId, dayNum);

    if (!day) {
        return null;
    }

    const [
        businessActivity,
        inventoryMovements,
        replenishment,
        brainActivity,
        unmetDemand,
        financialPosition
    ] = await Promise.all([
        getDailyBusinessActivity(runId, dayNum),
        getDailyInventoryMovements(runId, dayNum),
        getDailyReplenishment(runId, dayNum),
        getDailyBrainActivity(runId, dayNum),
        getDailyUnmetDemand(runId, dayNum),
        getDailyFinancialPosition(runId, dayNum)
    ]);

    return {
        day,
        businessActivity,
        inventoryMovements,
        replenishment,
        brainActivity,
        unmetDemand,
        financialPosition
    };
};

module.exports = {
    getDailyReport
};