const { reportDb } = require('../../db/report');
const { dbGet, dbAll, dbRun } = require('../../db/dbHandler');

const getReportsByRun = async (runId) => {
    return await dbAll(
        reportDb,
        `SELECT * FROM reports
        WHERE run_id = ?
        ORDER BY finding_number ASC`,
        [runId]
    );
};

const getReportById = async (id) => {
    return await dbGet(
        reportDb,
        `SELECT * FROM reports WHERE id = ?`,
        [id]
    );
};

const getReportByRunAndFinding = async (runId, findingNumber) => {
    return await dbGet(
        reportDb,
        `SELECT * FROM reports
        WHERE run_id = ? AND finding_number = ?`,
        [runId, findingNumber]
    );
};

const reportExistsByRunAndFinding = async (runId, findingNumber) => {
    const report = await getReportByRunAndFinding(runId, findingNumber);
    return !!report;
};

const reportExists = async (id) => {
    const report = await getReportById(id);
    return !!report;
};

const createReport = async (runId, details) => {
    if (
        !details ||
        details.finding_number == null ||
        !details.title ||
        !details.observation ||
        !details.diagnosis ||
        !details.business_implication ||
        !details.recommendation
    ) {
        throw new Error(`Invalid report details: ${JSON.stringify(details)}`);
    }

    return await dbRun(
        reportDb,
        `INSERT INTO reports (
            run_id,
            finding_number,
            title,
            observation,
            diagnosis,
            business_implication,
            recommendation,
            model_limitations
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            runId,
            details.finding_number,
            details.title.trim(),
            details.observation.trim(),
            details.diagnosis.trim(),
            details.business_implication.trim(),
            details.recommendation.trim(),
            details.model_limitations?.trim() || null
        ]
    );
};

const updReport = async (id, details) => {
    return await dbRun(
        reportDb,
        `UPDATE reports
        SET title = ?,
            observation = ?,
            diagnosis = ?,
            business_implication = ?,
            recommendation = ?,
            model_limitations = ?
        WHERE id = ?`,
        [
            details.title.trim(),
            details.observation.trim(),
            details.diagnosis.trim(),
            details.business_implication.trim(),
            details.recommendation.trim(),
            details.model_limitations?.trim() || null,
            id
        ]
    );
};

module.exports = {
    getReportsByRun,
    getReportById,
    getReportByRunAndFinding,
    reportExistsByRunAndFinding,
    reportExists,
    createReport,
    updReport
};