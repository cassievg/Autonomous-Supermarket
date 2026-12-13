import instance from "../../libs/request";

const getReportsByRun = async (runId) => {
    const res = await instance.get(`/reports/run/${runId}`);
    return res.data;
};

const getReportById = async (id) => {
    const res = await instance.get(`/reports/${id}`);
    return res.data;
};

const createReport = async (runId, details) => {
    const res = await instance.post(`/reports/run/${runId}`, details);
    return res.data;
};

const updReport = async (id, details) => {
    const res = await instance.put(`/reports/${id}`, details);
    return res.data;
};

const getDailyReport = async (runId, dayNum) => {
    const res = await instance.get(`/daily-reports/run/${runId}/day/${dayNum}`);
    return res.data;
};

export {
    getReportsByRun,
    getReportById,
    createReport,
    updReport,
    getDailyReport
};