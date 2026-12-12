const {
    getDaysByRun,
    getTransactionsByRun,
    getInvSnapshotsByRun,
    getInvMovementsByRun,
    getInvLotsByRun,
    getReplenishmentsByRun,
    getBrainEventsByRun,
    getTransactionItemsByRun,
    getRevenueByRun,
    getCogsByRun,
    getExpiredByRun,
    getClosingCashByRun,
    getInvSnapshotsByRunAndDay,
    getUnmetDemandByRun
} = require('../fetches/dailies');

const {
    getRunProducts,
    getRunCustomers
} = require('../fetches/runs');
const { DEFAULT_DURATION, BRAIN_EVENTS } = require('../variables/variables');

const safeDivide = (numerator, denominator) => {
    return denominator === 0 ? 0 : numerator / denominator;
};

const getDayLookup = (days) => {
    return new Map(
        days.map(day => [day.id, day.day_num])
    );
};

const getSnapshotTotals = (dayNum, invSnapshots, dayLookup) => {
    const daySnapshots = invSnapshots.filter(
        snapshot => dayLookup.get(snapshot.day_id) === dayNum
    );

    return {
        quantity: daySnapshots.reduce(
            (total, snapshot) => total + snapshot.closing_qty, 0
        ),
        value: daySnapshots.reduce(
            (total, snapshot) => total + snapshot.closing_val, 0
        )
    };
};

const getDayGroupPerformance = (groupDays) => {
    const total_customers = groupDays.reduce(
        (total, day) => total + day.total_customers_visits, 0
    );

    const total_tx = groupDays.reduce(
        (total, day) => total + day.total_transactions, 0
    );

    const total_units_sold = groupDays.reduce(
        (total, day) => total + day.units_sold, 0
    );

    const sales_revenue = groupDays.reduce(
        (total, day) => total + day.total_sales, 0
    );

    const total_cogs = groupDays.reduce(
        (total, day) => total + day.cogs, 0
    );

    return {
        days: groupDays.length,
        total_customers: total_customers,
        total_tx: total_tx,
        total_units_sold: total_units_sold,
        sales_revenue: sales_revenue,
        total_cogs: total_cogs,
        gross_profit: sales_revenue - total_cogs,

        average_customers: safeDivide(total_customers, groupDays.length),
        average_tx: safeDivide(total_tx, groupDays.length),
        average_basket_size: safeDivide(total_units_sold, total_tx),
        average_transaction_val: safeDivide(sales_revenue, total_tx)
    };
};

const getCustomerSegmentActivity = (customers, activity, field) => {
    const groups = new Map();

    for (const customer of customers) {
        const segment = customer[field] || 'UNSPECIFIED';

        if (!groups.has(segment)) {
            groups.set(segment, {
                segment: segment,
                customers: 0,
                activeCustomers: 0,
                visits: 0,
                totalSpend: 0
            });
        };

        const group = groups.get(segment);
        const customerActivity = activity.get(customer.id);

        group.customers++;

        if (customerActivity.visits > 0) {
            group.activeCustomers++;
        };

        group.visits += customerActivity.visits;
        group.totalSpend += customerActivity.totalSpend;
    };

    return Array.from(groups.values()).map(group => ({
        ...group,
        averageVisitsPerActiveCustomer: safeDivide(
            group.visits,
            group.activeCustomers
        ),
        averageTransactionValue: safeDivide(
            group.totalSpend,
            group.visits
        )
    })).sort((a, b) => b.visits - a.visits);
};

const getCustomerActivity = (customers, transactions, days) => {
    const dayLookup = getDayLookup(days);
    const activity = new Map();

    for (const customer of customers) {
        activity.set(customer.id, {
            visits: 0,
            totalSpend: 0,
            activeDays: new Set()
        });
    };

    for (const tx of transactions) {
        const customerActivity = activity.get(tx.customer_id);

        if (!customerActivity) continue;

        customerActivity.visits++;
        customerActivity.totalSpend += tx.total_price;
        customerActivity.activeDays.add(dayLookup.get(tx.day_id));
    };

    const customerRecords = customers.map(customer => {
        const customerActivity = activity.get(customer.id);

        return {
            customerId: customer.customer_id,
            type: customer.type,
            mission: customer.shopping_mission,
            visits: customerActivity.visits,
            totalSpend: customerActivity.totalSpend,
            activeDays: customerActivity.activeDays.size
        };
    });

    const activeCustomers = customerRecords.filter(
        customer => customer.visits > 0
    );

    const repeatCustomers = activeCustomers.filter(
        customer => customer.visits > 1
    );

    const oneTimeCustomers = activeCustomers.filter(
        customer => customer.visits === 1
    );

    return {
        overview: {
            uniqueCustomers: customers.length,
            activeCustomers: activeCustomers.length,
            repeatCustomers: repeatCustomers.length,
            oneTimeCustomers: oneTimeCustomers.length,
            totalVisits: transactions.length,
            averageVisitsPerCustomer: safeDivide(
                transactions.length,
                activeCustomers.length
            )
        },

        byType: getCustomerSegmentActivity(
            customers, activity, 'type'
        ),

        byMission: getCustomerSegmentActivity(
            customers, activity, 'shopping_mission'
        ),

        customers: customerRecords,

        daily: days
            .filter(day => day.day_num > 0)
            .map(day => ({
                dayNum: day.day_num,
                dayName: day.day_name,
                visits: day.total_customers_visits
            }))
    };
};

const getProductPerformance = (products, transactionItems) => {
    const productMap = new Map();

    for (const product of products) {
        productMap.set(product.product_id, {
            productId: product.product_id,
            name: product.name,
            categoryName: product.category_name,
            unitsSold: 0,
            revenue: 0,
            cogs: 0,
            grossProfit: 0
        });
    };

    for (const item of transactionItems) {
        const product = productMap.get(item.product_id);

        if (!product) continue;

        product.unitsSold += item.qty;
        product.revenue += item.line_price;
        product.cogs += item.line_cogs;
    };

    const result = Array.from(productMap.values());

    for (const product of result) {
        product.grossProfit = product.revenue - product.cogs;
    };

    return result;
};

const getCategoryPerformance = (productPerformance) => {
    const categoryMap = new Map();

    for (const product of productPerformance) {
        if (!categoryMap.has(product.categoryName)) {
            categoryMap.set(product.categoryName, {
                categoryName: product.categoryName,
                productCount: 0,
                unitsSold: 0,
                revenue: 0,
                cogs: 0,
                grossProfit: 0
            });
        };

        const category = categoryMap.get(product.categoryName);

        category.productCount++;
        category.unitsSold += product.unitsSold;
        category.revenue += product.revenue;
        category.cogs += product.cogs;
        category.grossProfit += product.grossProfit;
    };

    return Array.from(categoryMap.values()).sort(
        (a, b) => b.revenue - a.revenue
    );
};

const getTopSellingProducts = (productPerformance, limit = 5) => {
    return [...productPerformance]
        .sort((a, b) => b.unitsSold - a.unitsSold)
        .slice(0, limit);
};

const getSlowSellingProducts = (productPerformance, limit = 5) => {
    return [...productPerformance]
        .sort((a, b) => {
            if (a.unitsSold === b.unitsSold) {
                return a.revenue - b.revenue;
            };

            return a.unitsSold - b.unitsSold;
        })
        .slice(0, limit);
};

const getExpiredValue = (invMovements, products) => {
    const productMap = new Map(
        products.map(product => [
            product.product_id,
            product.unit_cost
        ])
    );

    return invMovements
        .filter(movement => movement.movement_type === 'EXPIRED')
        .reduce((total, movement) => {
            const unitCost = productMap.get(movement.product_id);

            return total + (Math.abs(movement.qty_change) * unitCost);
        }, 0);
};

const getExpiryPerformance = (invMovements, products) => {
    const expiryMap = new Map();
    const expiredMovements = invMovements.filter(m => m.movement_type === 'EXPIRED');

    for (const expiry of expiredMovements) {
        if (!expiryMap.has(expiry.product_id)) {
            expiryMap.set(expiry.product_id, {
                productId: expiry.product_id,
                expiredUnits: 0
            });
        };

        const product = expiryMap.get(expiry.product_id);

        product.expiredUnits += Math.abs(expiry.qty_change);
    };

    const expiryByProductId = Array.from(expiryMap.values()).map(expiry => {
        const product = products.find(
            p => p.product_id === expiry.productId
        );

        return {
            product_id: expiry.productId,
            name: product.name,
            category_name: product.category_name,
            expired_units: expiry.expiredUnits,
            write_off_value: expiry.expiredUnits * product.unit_cost
        };
    });

    let expiredTotal = 0;
    let writeOffTotal = 0;
    for (const item of expiryByProductId) {
        expiredTotal += item.expired_units;
        writeOffTotal += item.write_off_value;
    };

    return {
        total_units_expired: expiredTotal,
        total_write_off_value: writeOffTotal,
        by_product: expiryByProductId
    };
};

const getExpiryByCategory = (expiryByProductId) => {
    const categoryMap = new Map();

    for (const item of expiryByProductId) {
        if (!categoryMap.has(item.category_name)) {
            categoryMap.set(item.category_name, {
                category_name: item.category_name,
                expired_units: 0,
                write_off_value: 0
            });
        };

        const category = categoryMap.get(item.category_name);

        category.expired_units += item.expired_units;
        category.write_off_value += item.write_off_value;
    };

    return Array.from(categoryMap.values());
};

const getStockAvailability = (unmetDemand, products) => {
    const productMap = new Map();

    for (const demand of unmetDemand) {
        if (!productMap.has(demand.product_id)) {
            productMap.set(demand.product_id, {
                productId: demand.product_id,
                requestedQty: 0,
                allocatedQty: 0,
                unfulfilledQty: 0,
                affectedCustomers: new Set(),
                occurrences: 0,
                stockoutOccurrences: 0,
                stockoutUnfulfilledQty: 0
            });
        };

        const product = productMap.get(demand.product_id);

        product.requestedQty += demand.requested_qty;
        product.allocatedQty += demand.allocated_qty;
        product.unfulfilledQty += demand.unfulfilled_qty;

        product.affectedCustomers.add(demand.customer_id);
        product.occurrences++;

        if (demand.is_stockout) {
            product.stockoutOccurrences++;
            product.stockoutUnfulfilledQty += demand.unfulfilled_qty;
        }
    };

    const byProduct = Array.from(productMap.values()).map(item => {
        const product = products.find(
            p => p.product_id === item.productId
        );

        return {
            product_id: item.productId,
            name: product.name,
            category_name: product.category_name,
            requested_units: item.requestedQty,
            allocated_units: item.allocatedQty,
            unfulfilled_units: item.unfulfilledQty,
            unfulfilled_rate: item.requestedQty > 0
                ? (safeDivide(item.unfulfilledQty, item.requestedQty))
                : 0,
            occurrences: item.occurrences,
            estimated_unfulfilled_value: item.unfulfilledQty * product.unit_price,
            affected_customers: item.affectedCustomers.size,
            stockout_occurrences: item.stockoutOccurrences,
            stockout_unfulfilled_units: item.stockoutUnfulfilledQty
        };
    });

    const summary = byProduct.reduce((total, item) => ({
        requested_units: total.requested_units + item.requested_units,
        allocated_units: total.allocated_units + item.allocated_units,
        unfulfilled_units: total.unfulfilled_units + item.unfulfilled_units,
        occurrences: total.occurrences + item.occurrences,

        estimated_unfulfilled_value:
            total.estimated_unfulfilled_value + item.estimated_unfulfilled_value,

        stockout_occurrences:
            total.stockout_occurrences + item.stockout_occurrences,

        stockout_unfulfilled_units:
            total.stockout_unfulfilled_units + item.stockout_unfulfilled_units
    }), {
        requested_units: 0,
        allocated_units: 0,
        unfulfilled_units: 0,
        occurrences: 0,
        estimated_unfulfilled_value: 0,
        stockout_occurrences: 0,
        stockout_unfulfilled_units: 0
    });

    summary.affected_customers = new Set(
        unmetDemand.map(demand => demand.customer_id)
    ).size;

    summary.unfulfilled_rate = summary.requested_units > 0
        ? (safeDivide(summary.unfulfilled_units, summary.requested_units))
        : 0;

    summary.products_stocked_out = byProduct.filter(
        item => item.stockout_occurrences > 0
    ).length;

    return {
        summary,
        by_product: byProduct
    };
};

const getStockAvailabilityByCategory = (byProduct, unmetDemand) => {
    const categoryMap = new Map();

    for (const item of byProduct) {
        if (!categoryMap.has(item.category_name)) {
            categoryMap.set(item.category_name, {
                category_name: item.category_name,
                requested_units: 0,
                allocated_units: 0,
                unfulfilled_units: 0,
                affectedCustomers: new Set(),
                occurrences: 0,
                estimated_unfulfilled_value: 0,
                stockout_occurrences: 0,
                stockout_unfulfilled_units: 0
            });
        };

        const category = categoryMap.get(item.category_name);

        category.requested_units += item.requested_units;
        category.allocated_units += item.allocated_units;
        category.unfulfilled_units += item.unfulfilled_units;
        category.occurrences += item.occurrences;
        category.estimated_unfulfilled_value += item.estimated_unfulfilled_value;
        category.stockout_occurrences += item.stockout_occurrences;
        category.stockout_unfulfilled_units += item.stockout_unfulfilled_units;
    };

    for (const demand of unmetDemand) {
        const product = byProduct.find(
            item => item.product_id === demand.product_id
        );

        if (product) {
            categoryMap.get(product.category_name)
                .affectedCustomers.add(demand.customer_id);
        };
    };

    return Array.from(categoryMap.values()).map(category => ({
        ...category,
        affected_customers: category.affectedCustomers.size,
        affectedCustomers: undefined
    }));
};

const getBrainEventSummary = (brainEvents, eventType, days, products) => {
    const events = brainEvents.filter(
        event => event.event === eventType
    );

    return {
        total: events.length,
        events: detailBrainEvents(events, days, products)
    };
};

const getLowStockPerformance = (brainEvents, days, products) => {
    const lowStockEvents = brainEvents.filter(
        event => event.event === BRAIN_EVENTS.LOW_STOCK
    );

    const fullOrders = lowStockEvents.filter(
        event => event.outcome_message.includes('FULL ORDER PLACED')
    );

    const partialOrders = lowStockEvents.filter(
        event => event.outcome_message.includes('PARTIAL ORDER PLACED')
    );

    const insufficientCash = lowStockEvents.filter(
        event => event.outcome_message.includes('INSUFFICIENT BALANCE')
    );

    return {
        total_low_stock_events: lowStockEvents.length,
        full_orders: fullOrders.length,
        partial_orders: partialOrders.length,
        insufficient_cash_events: insufficientCash.length,
        cash_constrained_events:
            partialOrders.length + insufficientCash.length,

        events: detailBrainEvents(lowStockEvents, days, products)
    };
};

const getBrainPerformance = (brainEvents, days, products) => {
    const lowStockDecisions = getLowStockPerformance(
        brainEvents, days, products
    );

    return {
        low_stock_decisions: lowStockDecisions,

        expiry_warnings: getBrainEventSummary(
            brainEvents,
            BRAIN_EVENTS.CLOSE_TO_EXPIRY,
            days,
            products
        ),

        expiry_actions: getBrainEventSummary(
            brainEvents,
            BRAIN_EVENTS.SPOILAGE,
            days,
            products
        ),

        replenishment_actions: getBrainEventSummary(
            brainEvents,
            BRAIN_EVENTS.RESTOCK,
            days,
            products
        ),

        slow_mover_responses: getBrainEventSummary(
            brainEvents,
            BRAIN_EVENTS.SLOW_MOVER,
            days,
            products
        )
    };
};

const detailBrainEvents = (events, days, products) => {
    const dayLookup = getDayLookup(days);

    const productLookup = new Map(
        products.map(product => [
            product.product_id,
            product
        ])
    );

    return events.map(event => {
        const product = productLookup.get(event.product_id);

        return {
            id: event.id,
            day_num: dayLookup.get(event.day_id),
            timestamp: event.timestamp,
            product_id: event.product_id,
            product_name: product?.name || 'Unknown Product',
            category_name: product?.category_name || 'Unknown Category',
            event: event.event,
            action: event.action,
            outcome_message: event.outcome_message
        };
    });
};

const getReplenishmentPerformance = (replenishments, products, days) => {
    const productLookup = new Map(
        products.map(product => [product.product_id, product])
    );

    const dayLookup = getDayLookup(days);

    const orderRecords = replenishments.map(order => {
        const product = productLookup.get(order.product_id);

        return {
            order_id: order.id,
            product_id: order.product_id,
            product_name: product.name,
            category_name: product.category_name,

            order_day: dayLookup.get(order.order_day_id),

            expected_delivery_day: order.expected_delivery_day_num,

            actual_delivery_day: order.actual_delivery_day_id
                ? dayLookup.get(order.actual_delivery_day_id)
                : null,

            quantity_ordered: order.qty_ordered,
            total_cost: order.total_cost,
            reason: order.reason,
            status: order.status
        };
    });

    const summary = orderRecords.reduce((total, order) => {
        const received = order.status === 'RECEIVED';

        total.total_units_ordered += order.quantity_ordered;
        total.total_spend += order.total_cost;

        if (received) {
            total.received_orders++;
            total.total_units_received += order.quantity_ordered;
        } else {
            total.pending_orders++;
        };

        return total;
    }, {
        total_orders: orderRecords.length,
        total_units_ordered: 0,
        total_spend: 0,
        received_orders: 0,
        pending_orders: 0,
        total_units_received: 0
    });

    return {
        summary,
        by_product: groupOrders(orderRecords, 'product_name'),
        by_category: groupOrders(orderRecords, 'category_name'),
        orders: orderRecords
    };
};

const groupOrders = (orders, field) => {
    const groups = new Map();

    for (const order of orders) {
        const key = order[field];

        if (!groups.has(key)) {
            groups.set(key, {
                name: key,
                orders: 0,
                units_ordered: 0,
                total_spend: 0,
                units_received: 0
            });
        };

        const group = groups.get(key);

        group.orders++;
        group.units_ordered += order.quantity_ordered;
        group.total_spend += order.total_cost;

        if (order.status === 'RECEIVED') {
            group.units_received += order.quantity_ordered;
        };
    };

    return Array.from(groups.values()).sort(
        (a, b) => b.total_spend - a.total_spend
    );
};

const getSlowMovingProducts = (invSnapshots, invMovements, products, days, limit = 5) => {
    const dayLookup = getDayLookup(days);

    const productMap = new Map();

    for (const product of products) {
        productMap.set(product.product_id, {
            product_id: product.product_id,
            name: product.name,
            category_name: product.category_name,
            unit_cost: product.unit_cost,
            units_sold: 0,
            days_available: 0,
            days_observed: 0,
            closing_qty: 0
        });
    };

    for (const movement of invMovements) {
        if (movement.movement_type !== 'SOLD') continue;

        const product = productMap.get(movement.product_id);

        if (product) {
            product.units_sold += Math.abs(movement.qty_change);
        };
    };

    for (const snapshot of invSnapshots) {
        const product = productMap.get(snapshot.product_id);
        const dayNum = dayLookup.get(snapshot.day_id);

        if (!product || dayNum === 0) continue;

        product.days_observed++;

        if (snapshot.closing_qty > 0 || snapshot.units_sold_today > 0) {
            product.days_available++;
        };

        if (dayNum === DEFAULT_DURATION) {
            product.closing_qty = snapshot.closing_qty;
        };
    };

    return Array.from(productMap.values())
        .filter(product =>
            product.closing_qty > 0 &&
            product.days_available > 0
        )
        .map(product => ({
            ...product,
            sales_velocity: safeDivide(
                product.units_sold,
                product.days_available
            ),
            availability_rate: safeDivide(
                product.days_available,
                product.days_observed
            ) * 100,
            closing_inventory_value:
                product.closing_qty * product.unit_cost
        }))
        .sort((a, b) => a.sales_velocity - b.sales_velocity)
        .slice(0, limit);
};

const getClosingInventoryByCategory = (
    invSnapshots,
    products,
    days
) => {
    const dayLookup = getDayLookup(days);

    const productMap = new Map(
        products.map(product => [
            product.product_id,
            product
        ])
    );

    const categoryMap = new Map();
    const byProduct = [];

    for (const snapshot of invSnapshots) {
        const dayNum = dayLookup.get(snapshot.day_id);

        if (dayNum !== DEFAULT_DURATION) continue;

        const product = productMap.get(snapshot.product_id);

        if (!product || snapshot.closing_qty <= 0) continue;

        const closingValue =
            snapshot.closing_qty * product.unit_cost;

        byProduct.push({
            product_id: product.product_id,
            name: product.name,
            category_name: product.category_name,
            closing_qty: snapshot.closing_qty,
            closing_inventory_value: closingValue
        });

        if (!categoryMap.has(product.category_name)) {
            categoryMap.set(product.category_name, {
                name: product.category_name,
                products_with_stock: 0,
                closing_quantity: 0,
                closing_value: 0
            });
        }

        const category = categoryMap.get(product.category_name);

        category.products_with_stock++;
        category.closing_quantity += snapshot.closing_qty;
        category.closing_value += closingValue;
    }

    return {
        by_category: Array.from(categoryMap.values())
            .sort((a, b) => b.closing_value - a.closing_value),

        by_product: byProduct
            .sort((a, b) =>
                b.closing_inventory_value - a.closing_inventory_value
            )
    };
};

const getRunReportData = async (runId) => {
    const [
        business,
        inventory,
        assurance
    ] = await Promise.all([
        getBusinessReportData(runId),
        getInvReportData(runId),
        getAssuranceReportData(runId)
    ]);

    return {
        business,
        inventory,
        assurance
    };
};

const getBusinessReportData = async (runId) => {
    const [
        days,
        transactions,
        transactionItems,
        runRevenue,
        runCogs,
        expired,
        invMovements,
        products,
        closingCash,
        runCustomers,
        closingInv
    ] = await Promise.all([
        getDaysByRun(runId),
        getTransactionsByRun(runId),
        getTransactionItemsByRun(runId),
        getRevenueByRun(runId),
        getCogsByRun(runId),
        getExpiredByRun(runId),
        getInvMovementsByRun(runId),
        getRunProducts(runId),
        getClosingCashByRun(runId),
        getRunCustomers(runId),
        getInvSnapshotsByRunAndDay(runId, DEFAULT_DURATION)
    ]);

    const total_tx = transactions.length;

    const total_customers = days.reduce(
        (total, day) => total + day.total_customers_visits,
        0
    );

    const total_units_sold = transactionItems.reduce(
        (total, item) => total + item.qty,
        0
    );

    const sales_revenue = runRevenue.total_revenue;
    const total_cogs = runCogs.total_cogs;
    const gross_profit = sales_revenue - total_cogs;

    const expired_units = expired.expired_qty;
    const expired_value = getExpiredValue(invMovements, products);

    const closing_cash = closingCash.closing_cash;

    const closing_inv = closingInv;

   const closing_inv_val = closing_inv.reduce(
        (total, item) => total + item.closing_val,
        0
    );

    const average_customers = safeDivide(
        total_customers,
        DEFAULT_DURATION
    );

    const average_basket_size = safeDivide(
        total_units_sold,
        total_tx
    );

    const average_transaction_val = safeDivide(
        sales_revenue,
        total_tx
    );

    const tradingDays = days.filter(day => day.day_num > 0);

    const weekdays = tradingDays.filter(day =>
        !['SATURDAY', 'SUNDAY'].includes(day.day_name)
    );

    const weekends = tradingDays.filter(day =>
        ['SATURDAY', 'SUNDAY'].includes(day.day_name)
    );

    const weekdayPerformance = getDayGroupPerformance(weekdays);
    const weekendPerformance = getDayGroupPerformance(weekends);

    const customerActivity = getCustomerActivity(
        runCustomers,
        transactions,
        days
    );

    const productPerformance = getProductPerformance(
        products,
        transactionItems
    );

    const categoryPerformance = getCategoryPerformance(
        productPerformance
    );

    const topSellingProducts = getTopSellingProducts(
        productPerformance
    );

    const weakSellingProducts = getSlowSellingProducts(
        productPerformance
    );

    return {
        summary: {
            total_customers: total_customers,
            total_tx: total_tx,
            total_units_sold: total_units_sold,
            sales_revenue: sales_revenue,
            total_cogs: total_cogs,
            gross_profit: gross_profit,
            expired_units: expired_units,
            expired_value: expired_value,
            closing_cash: closing_cash,
            closing_inv_val: closing_inv_val,

            average_customers: average_customers,
            average_basket_size: average_basket_size,
            average_transaction_val: average_transaction_val,

            weekdays: weekdayPerformance,
            weekends: weekendPerformance,
        },
        
        customer_activity: customerActivity,

        product_performance: productPerformance,

        category_performance: categoryPerformance,

        top_selling_products: topSellingProducts,

        weak_selling_products: weakSellingProducts,
    };
};

const getInvReportData = async (runId) => {
    const [
        days,
        invSnapshots,
        invMovements,
        invLots,
        replenishments,
        brainEvents,
        unmetDemand,
        products
    ] = await Promise.all([
        getDaysByRun(runId),
        getInvSnapshotsByRun(runId),
        getInvMovementsByRun(runId),
        getInvLotsByRun(runId),
        getReplenishmentsByRun(runId),
        getBrainEventsByRun(runId),
        getUnmetDemandByRun(runId),
        getRunProducts(runId)
    ]);

    const dayLookup = getDayLookup(days);

    const totalUnitsSold = invMovements
        .filter(movement => movement.movement_type === 'SOLD')
        .reduce((total, movement) => total + Math.abs(movement.qty_change), 0);

    const totalUnitsExpired = invMovements
        .filter(movement => movement.movement_type === 'EXPIRED')
        .reduce((total, movement) => total + Math.abs(movement.qty_change), 0);

    const replenishmentLots = invLots.filter(
        lot => dayLookup.get(lot.received_day_id) > 0
    );

    const totalUnitsReceived = replenishmentLots.reduce(
        (total, lot) => total + lot.qty_received,
        0
    );

    const openingInventory = getSnapshotTotals(
        0, invSnapshots, dayLookup
    );

    const closingInventory = getSnapshotTotals(
        DEFAULT_DURATION, invSnapshots, dayLookup
    );

    const expiryPerformance = getExpiryPerformance(
        invMovements,
        products
    );

    const expiryByCategory = getExpiryByCategory(
        expiryPerformance.by_product
    );

    const stockAvailability = getStockAvailability(
        unmetDemand,
        products
    );

    const stockAvailabilityByCategory = getStockAvailabilityByCategory(
        stockAvailability.by_product,
        unmetDemand
    );

    const slowMovingProducts = getSlowMovingProducts(invSnapshots, invMovements, products, days);

    const brainPerformance = getBrainPerformance(
        brainEvents,
        days,
        products
    );
    
    const replenishmentPerformance = getReplenishmentPerformance(replenishments, products, days);

    const closingInventoryPerformance = getClosingInventoryByCategory(
        invSnapshots,
        products,
        days
    );

    return {
        overview: {
            opening_quantity: openingInventory.quantity,
            opening_value: openingInventory.value,

            closing_quantity: closingInventory.quantity,
            closing_value: closingInventory.value,

            total_units_sold: totalUnitsSold,
            total_units_expired: totalUnitsExpired,
            total_units_received: totalUnitsReceived,

            total_replenishment_spend: replenishmentPerformance.summary.total_spend,
            total_replenishment_orders: replenishmentPerformance.summary.total_orders
        },
        stock_availability: {
            ...stockAvailability,
            by_category: stockAvailabilityByCategory
        },
        expiry_performance: {
            ...expiryPerformance,
            by_category: expiryByCategory
        },
        slow_moving_products: slowMovingProducts,
        replenishment_performance: replenishmentPerformance,
        brain_performance: brainPerformance,
        closing_inventory: {
            ...closingInventory,
            ...closingInventoryPerformance
        },
    }
};

const getAssuranceReportData = async (runId) => {
    
};

module.exports = {
    getRunReportData,
    getBusinessReportData,
    getInvReportData,
    getAssuranceReportData
};