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

const chance = (probability) => {
    return Math.random() < probability;
};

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

        default:
            return null;
    }
};

const shouldCustomerVisit = (customer, dayName) => {
    const baseProbability = BASE_VISIT_PROBABILITY[customer.type];

    if (baseProbability === undefined) {
        throw new Error(`Unknown customer type: ${customer.type}`);
    }

    const matches = isActiveDay(customer.active_period, dayName);

    let probability = baseProbability;

    if (matches === true) {
        probability *= 1.5;
    } else if (matches === false) {
        probability *= 0.8;
    }

    probability = Math.min(probability, 1);

    return Math.random() < probability;
};

module.exports = {
    shouldCustomerVisit
};