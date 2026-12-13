const express = require('express');
const reportsRouter = express.Router();
const dailyRepsRouter = express.Router();

const {
    getReportsByRun,
    getReportById,
    reportExists,
    reportExistsByRunAndFinding,
    createReport,
    updReport
} = require('../services/fetches/reports');

const { runExists } = require('../services/fetches/runs');

const {
    validateRunId,
    validateReportId,
    validateCreateReport,
    validateUpdateReport
} = require('../validation/reportValidation');
const { getDailyReport } = require('../services/reports/dailiesCalc');

reportsRouter.get('/run/:runId', async (req, res) => {
    const { runId } = req.params;

    const validationError = validateRunId(runId);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const reports = await getReportsByRun(runId);

        return res.status(200).json(reports);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve reports.',
            details: err.message
        });
    };
});

reportsRouter.get('/:id', async (req, res) => {
    const { id } = req.params;

    const validationError = validateReportId(id);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        const report = await getReportById(id);

        if (!report) {
            return res.status(404).json({
                error: 'Report not found.'
            });
        };

        return res.status(200).json(report);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve report.',
            details: err.message
        });
    };
});

reportsRouter.post('/run/:runId', async (req, res) => {
    const { runId } = req.params;
    const details = req.body;

    const validationError = validateCreateReport(runId, details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        if (!(await runExists(runId))) {
            return res.status(404).json({
                error: 'Run not found.'
            });
        };

        if (await reportExistsByRunAndFinding(runId, details.finding_number)) {
            return res.status(409).json({
                error: 'This finding already exists for this run.'
            });
        };

        const result = await createReport(runId, details);

        return res.status(201).json({
            message: 'Report created successfully.',
            id: result.id
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to create report.',
            details: err.message
        });
    };
});

reportsRouter.put('/:id', async (req, res) => {
    const { id } = req.params;
    const details = req.body;

    const validationError = validateUpdateReport(id, details);

    if (validationError) {
        return res.status(400).json({ error: validationError });
    };

    try {
        if (!(await reportExists(id))) {
            return res.status(404).json({
                error: 'Report not found.'
            });
        };

        await updReport(id, details);

        return res.status(200).json({
            message: 'Report updated successfully.'
        });
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to update report.',
            details: err.message
        });
    };
});

dailyRepsRouter.get('/run/:runId/day/:dayNum', async (req, res) => {
    const { runId, dayNum } = req.params;

    const runIdError = validateRunId(runId);

    if (runIdError) {
        return res.status(400).json({ error: runIdError });
    };

    const parsedDayNum = Number(dayNum);

    if (
        !Number.isInteger(parsedDayNum) ||
        parsedDayNum < 1 ||
        parsedDayNum > 60
    ) {
        return res.status(400).json({
            error: 'Day number must be an integer between 1 and 60.'
        });
    };

    try {
        if (!(await runExists(runId))) {
            return res.status(404).json({
                error: 'Run not found.'
            });
        };

        const dailyReport = await getDailyReport(runId, parsedDayNum);

        if (!dailyReport) {
            return res.status(404).json({
                error: 'Daily report not found.'
            });
        };

        return res.status(200).json(dailyReport);
    } catch (err) {
        return res.status(500).json({
            error: 'Failed to retrieve daily report.',
            details: err.message
        });
    };
});

module.exports = {
    reportsRouter,
    dailyRepsRouter
};