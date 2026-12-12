import instance from "../../libs/request";

const getBrainRules = async () => {
    const res = await instance.get('/brainRules/');
    return res.data;
};

const getDefaultBrainRules = async () => {
    const res = await instance.get('/brainRules/default');
    return res.data;
};

const getBrainRuleById = async (id) => {
    const res = await instance.get(`/brainRules/${id}`);
    return res.data;
};

const createBrainRule = async (details) => {
    const res = await instance.post('/brainRules/', details);
    return res.data;
};

export {
    getBrainRules,
    getDefaultBrainRules,
    getBrainRuleById,
    createBrainRule
};