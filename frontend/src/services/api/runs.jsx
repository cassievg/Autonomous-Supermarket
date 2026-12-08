import instance from "../libs/request";

const getRunSetupOptions = async () => {
    const res = await instance.get('/runs/setup-options');
    return res.data;
};

const getRuns = async () => {
    const res = await instance.get('/runs/');
    return res.data;
};

const getRunById = async (id) => {
    const res = await instance.get(`/runs/${id}`);
    return res.data;
};

const createRun = async (details) => {
    const res = await instance.post('/runs/', details);
    return res.data;
};

export {
    getRunSetupOptions,
    getRuns,
    getRunById,
    createRun
};