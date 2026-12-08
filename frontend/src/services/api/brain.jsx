import instance from "../libs/request";

const getBrainRules = async () => {
    const res = await instance.get('/brainRules/');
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

const updBrainRule = async (details) => {
    const res = await instance.put(`/brainRules/${details.id}`, details);
    return res.data;
};

const delBrainRule = async (id) => {
    const res = await instance.delete(`/brainRules/${id}`);
    return res.data;
};

export {
    getBrainRules,
    getBrainRuleById,
    createBrainRule,
    updBrainRule,
    delBrainRule
};