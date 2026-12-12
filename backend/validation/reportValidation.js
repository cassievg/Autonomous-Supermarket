const validateRunId = (runId) => {
    if (
        runId == null ||
        !Number.isInteger(Number(runId)) ||
        Number(runId) <= 0
    ) {
        return 'Invalid run ID';
    }

    return null;
};

const validateReportId = (id) => {
    if (
        id == null ||
        !Number.isInteger(Number(id)) ||
        Number(id) <= 0
    ) {
        return 'Invalid report ID';
    }

    return null;
};

const validateFindingNumber = (findingNumber) => {
    if (
        findingNumber == null ||
        !Number.isInteger(Number(findingNumber)) ||
        Number(findingNumber) < 1 ||
        Number(findingNumber) > 3
    ) {
        return 'Finding number must be between 1 and 3';
    }

    return null;
};

const validateReportText = (value, fieldName) => {
    if (
        typeof value !== 'string' ||
        value.trim().length === 0
    ) {
        return `${fieldName} is required`;
    }

    return null;
};

const validateReportDetails = (details) => {
    if (!details || typeof details !== 'object' || Array.isArray(details)) {
        return 'Invalid report details';
    }

    const fields = [
        ['title', 'Title'],
        ['observation', 'Observation'],
        ['diagnosis', 'Diagnosis'],
        ['business_implication', 'Business implication'],
        ['recommendation', 'Recommendation']
    ];

    for (const [field, label] of fields) {
        const error = validateReportText(details[field], label);

        if (error) {
            return error;
        }
    }

    if (
        details.model_limitations != null &&
        typeof details.model_limitations !== 'string'
    ) {
        return 'Model limitations must be text';
    }

    if (
        details.model_limitations != null &&
        details.model_limitations.trim().length === 0
    ) {
        return 'Model limitations cannot be empty';
    }

    return null;
};

const validateCreateReport = (runId, details) => {
    const runIdError = validateRunId(runId);

    if (runIdError) {
        return runIdError;
    }

    const findingError = validateFindingNumber(details?.finding_number);

    if (findingError) {
        return findingError;
    }

    const detailsError = validateReportDetails(details);

    if (detailsError) {
        return detailsError;
    }

    if (
        details.model_limitations != null &&
        Number(details.finding_number) !== 1
    ) {
        return 'Model limitations can only be added to Finding 1';
    }

    return null;
};

const validateUpdateReport = (id, details) => {
    const idError = validateReportId(id);

    if (idError) {
        return idError;
    }

    return validateReportDetails(details);
};

module.exports = {
    validateRunId,
    validateReportId,
    validateFindingNumber,
    validateReportText,
    validateReportDetails,
    validateCreateReport,
    validateUpdateReport
};