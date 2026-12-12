
const {
    CUST_TYPES,
    ACTIVE_PERIOD
} = require('../variables/variables');

const BASE_VISIT_PROBABILITY = Object.freeze({
    [CUST_TYPES.WEEKLY]: 0.14,
    [CUST_TYPES.COMMUTER]: 0.45,
    [CUST_TYPES.GRAB_AND_GO]: 0.35,
    [CUST_TYPES.HEALTH_SHOPPER]: 0.12,
    [CUST_TYPES.IMPULSE_SHOPPER]: 0.25
});

const ACTIVE_PERIOD_MULTIPLIER = Object.freeze({
    [ACTIVE_PERIOD.START_OF_WEEK]: 1.5,
    [ACTIVE_PERIOD.END_OF_WEEK]: 1.5,
    [ACTIVE_PERIOD.WEEKENDS]: 1.5,
    [ACTIVE_PERIOD.WEEKDAYS]: 1.3
});

const NON_MATCHING_DAY_MULTIPLIER = 0.8;

const isActiveDay = (activePeriod, dayName) => {
    switch (activePeriod) {
        case ACTIVE_PERIOD.START_OF_WEEK:
            return ['MONDAY', 'TUESDAY'].includes(dayName);

        case ACTIVE_PERIOD.END_OF_WEEK:
            return dayName === 'FRIDAY';

        case ACTIVE_PERIOD.WEEKENDS:
            return ['SATURDAY', 'SUNDAY'].includes(dayName);

        case ACTIVE_PERIOD.WEEKDAYS:
            return !['SATURDAY', 'SUNDAY'].includes(dayName);

        // These describe times of day, not days of the week.
        case ACTIVE_PERIOD.LATE_NIGHTS:
        case ACTIVE_PERIOD.MORNINGS:
        case ACTIVE_PERIOD.MIDDAY:
        case ACTIVE_PERIOD.MEAL_TIME:
            return null;

        default:
            throw new Error(`Unknown active period: ${activePeriod}`);
    }
};

const shouldCustomerVisit = (customer, dayName) => {
    const baseProbability = BASE_VISIT_PROBABILITY[customer.type];

    if (baseProbability === undefined) {
        throw new Error(`Unknown customer type: ${customer.type}`);
    }

    const matches = isActiveDay(customer.active_period, dayName);

    let multiplier = 1;

    if (matches === true) {
        multiplier = ACTIVE_PERIOD_MULTIPLIER[customer.active_period];
    } else if (matches === false) {
        multiplier = NON_MATCHING_DAY_MULTIPLIER;
    }

    const probability = Math.min(baseProbability * multiplier, 1);

    return Math.random() < probability;
};

module.exports = {
    shouldCustomerVisit
};
