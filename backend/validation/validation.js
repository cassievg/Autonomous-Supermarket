const isValidDetails = (details) => {
    return details !== null && typeof details === 'object' && !Array.isArray(details);
};

const isValidId = (id) => {
    return isValidPositiveInteger(Number(id));
};

const isValidPositiveInteger = (value) => {
    return Number.isSafeInteger(value) && value > 0;
};

const isNonNegativeInteger = (value) => {
    return Number.isSafeInteger(value) && value >= 0;
};

const hasAtMost4Decimals = (value) => {
    return Math.abs(value * 10000 - Math.round(value * 10000)) < 1e-6;
};

const isValidMoney = (value) => {
    return typeof value === 'number' &&
        Number.isFinite(value) &&
        value >= 0 &&
        hasAtMost4Decimals(value);
};

const isValidAmount = (value) => {
    return typeof value === 'number' &&
        Number.isFinite(value) &&
        hasAtMost4Decimals(value);
};

const isValidText = (value) => {
    return typeof value === 'string' && value.trim() !== '';
};

const hasDuplicates = (values) => {
    return new Set(values).size !== values.length;
};

const isBool = (value) => {
    return [0, 1].includes(value);
};

const isValidVal = (value, list) => {
    return Object.values(list).includes(value);
};

module.exports = {
    isValidDetails,
    isValidId,
    isValidPositiveInteger,
    isNonNegativeInteger,
    isValidMoney,
    isValidAmount,
    isValidText,
    hasDuplicates,
    isBool,
    isValidVal
};