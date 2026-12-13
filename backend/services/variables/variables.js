const CUST_TYPES = Object.freeze({
    WEEKLY: "WEEKLY",
    COMMUTER: "COMMUTER",
    GRAB_AND_GO: "GRAB-AND-GO",
    HEALTH_SHOPPER: "HEALTH SHOPPER",
    IMPULSE_SHOPPER: "IMPULSE SHOPPER"
});

const MISSION = Object.freeze({
    URGENT_REPLENISHMENT: "URGENT REPLENISHMENT",
    MEAL_FOR_TONIGHT: "MEAL FOR TONIGHT",
    GRAB_AND_GO_MEAL: "GRAB-AND-GO MEAL",
    QUICK_TOPUP: "QUICK TOP-UP",
    IMPULSE_SNACK: "IMPULSE SNACK RUN"
});

const ACTIVE_PERIOD = Object.freeze({
    START_OF_WEEK: "START OF WEEK",
    END_OF_WEEK: "END OF WEEK",
    WEEKENDS: "WEEKENDS",
    WEEKDAYS: "WEEKDAYS",
    LATE_NIGHTS: "LATE NIGHTS",
    MORNINGS: "MORNINGS",
    MIDDAY: "MID-DAY",
    MEAL_TIME: "MEAL TIME"
});

const MOVEMENT_TYPES = Object.freeze({
    SOLD: 'SOLD',
    EXPIRED: 'EXPIRED',
});

const REPLENISHMENT_STATUSES = Object.freeze({
    ORDERED: 'ORDERED',
    RECEIVED: 'RECEIVED'
});

const MAX_PRODUCTS = 80;
const OPENING_INVENTORY_BUDGET = 40000;
const OPENING_OPERATING_CASH = 15000;
const DEFAULT_DURATION = 60;

const STATUSES = Object.freeze({
    INITIALIZING: 'INITIALIZING',
    READY: 'READY',
    RUNNING: 'RUNNING',
    COMPLETED: 'COMPLETED',
    FAILED: 'FAILED'
});

const BRAIN_EVENTS = Object.freeze({
    SPOILAGE: 'EXPIRED PRODUCT DETECTED',
    RESTOCK: 'PRODUCT SUPPLY RECEIVED',
    LOW_STOCK: 'ROP REACHED',
    CLOSE_TO_EXPIRY: 'EXPIRING PRODUCT DETECTED',
    STOCKOUT: 'STOCKOUT DETECTED',
    SLOW_MOVER: 'SLOW MOVER DETECTED'
});

const BRAIN_ACTIONS = Object.freeze({
    SPOILAGE: 'REMOVE SPOILED PRODUCT',
    RESTOCK: 'ADD SUPPLY TO INVENTORY',
    LOW_STOCK: 'LOW STOCK WARNING',
    CLOSE_TO_EXPIRY: 'INCOMING EXPIRY WARNING',
    STOCKOUT: 'REVIEW REPLENISHMENT',
    SLOW_MOVER: 'REPLENISHMENT QUANTITY REDUCED'
});

const BRAIN_OUTCOME = Object.freeze({
    SPOILAGE: (product, prevQty, newQty) => `PRODUCT ${product} DISPOSED: ${prevQty} -> ${newQty} UNITS`,
    RESTOCK: (product, prevQty, newQty) => `PRODUCT ${product} RESTOCKED: ${prevQty} -> ${newQty} UNITS`,
    LOW_STOCK: (product) => `WARNING: ${product} HAS REACHED ROP`,
    CLOSE_TO_EXPIRY: (product, remainQty, days) => `WARNING: ${remainQty} UNITS OF PRODUCT ${product} IS EXPIRING IN ${days} DAY(S)`,
    FULL_ORDER: (product, units) => `FULL ORDER PLACED: ORDERED ${units} UNITS OF PRODUCT ${product}`,
    PARTIAL_ORDER: (product, units, qtyToOrder) => `PARTIAL ORDER PLACED: ORDERED ${units}/${qtyToOrder} UNITS OF PRODUCT ${product}`,
    INSUFFICIENT_CASH: (product) => `PRODUCT ${product} RESTOCK FAILED: INSUFFICIENT BALANCE`,
    STOCKOUT: (product) => `WARNING: PRODUCT ${product} HAS STOCKED OUT`,
    SLOW_MOVER: (product) => `REPLENISHMENT FOR PRODUCT ${product} HAS BEEN REDUCED`,
});

const WEEKDAYS = Object.freeze([
    'SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY',
    'THURSDAY', 'FRIDAY', 'SATURDAY'
]);

const SIM_START_WEEKDAY = 1;

const DELIVERY_DAYS = 1;

const STOCK_STATUS = Object.freeze({
    LOW_STOCK: 'LOW STOCK',
    EXPIRED: 'EXPIRED' 
});

const SLOW_MOVER_DEFAULTS = Object.freeze({
    slow_mover_days: 14,
    slow_mover_cover: 3
});

const MINIMUM_REPLENISHMENT = 15;

const MIN_OBV_DAYS = 7;

const PRODUCT_QTY = Object.freeze({
    [MISSION.URGENT_REPLENISHMENT]: [1, 4],
    [MISSION.MEAL_FOR_TONIGHT]: [1, 3],
    [MISSION.GRAB_AND_GO_MEAL]: [1, 2],
    [MISSION.QUICK_TOPUP]: [1, 3],
    [MISSION.IMPULSE_SNACK]: [1, 2]
});

const MISSION_CATEGORIES = Object.freeze({
    [MISSION.URGENT_REPLENISHMENT]: [
        'Grocery & Pantry',
        'Dairy & Chilled',
        'Household Essentials',
        'Personal Care'
    ],

    [MISSION.MEAL_FOR_TONIGHT]: [
        'Grocery & Pantry',
        'Bakery & Ready-to-Eat',
        'Fresh Produce',
        'Dairy & Chilled'
    ],

    [MISSION.GRAB_AND_GO_MEAL]: [
        'Bakery & Ready-to-Eat',
        'Drinks',
        'Snacks & Confectionery'
    ],

    [MISSION.QUICK_TOPUP]: [
        'Grocery & Pantry',
        'Drinks',
        'Dairy & Chilled',
        'Personal Care'
    ],

    [MISSION.IMPULSE_SNACK]: [
        'Snacks & Confectionery',
        'Drinks',
        'Bakery & Ready-to-Eat'
    ]
});

const BASKET_SIZE = Object.freeze({
    [MISSION.URGENT_REPLENISHMENT]: [1, 4],
    [MISSION.MEAL_FOR_TONIGHT]: [2, 5],
    [MISSION.GRAB_AND_GO_MEAL]: [1, 3],
    [MISSION.QUICK_TOPUP]: [1, 4],
    [MISSION.IMPULSE_SNACK]: [1, 3]
});

module.exports = {
    CUST_TYPES,
    MISSION,
    ACTIVE_PERIOD,
    MOVEMENT_TYPES,
    REPLENISHMENT_STATUSES,
    MAX_PRODUCTS,
    OPENING_INVENTORY_BUDGET,
    OPENING_OPERATING_CASH,
    DEFAULT_DURATION,
    STATUSES,
    BRAIN_EVENTS,
    BRAIN_ACTIONS,
    BRAIN_OUTCOME,
    WEEKDAYS,
    SIM_START_WEEKDAY,
    DELIVERY_DAYS,
    STOCK_STATUS,
    SLOW_MOVER_DEFAULTS,
    MINIMUM_REPLENISHMENT,
    MIN_OBV_DAYS,
    PRODUCT_QTY,
    MISSION_CATEGORIES,
    BASKET_SIZE
};