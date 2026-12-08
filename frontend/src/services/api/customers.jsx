import instance from "../libs/request";

const getCustomers = async (active) => {
    const res = await instance.get('/customers/', { params: { active } });
    return res.data;
};

const getCustomerById = async (id) => {
    const res = await instance.get(`/customers/${id}`);
    return res.data;
};

const createCustomer = async (details) => {
    const res = await instance.post('/customers/', details);
    return res.data;
};

const updCustomer = async (details) => {
    const res = await instance.put(`/customers/${details.id}`, details);
    return res.data;
};

const delCustomer = async (id) => {
    const res = await instance.delete(`/customers/${id}`);
    return res.data;
};

export {
    getCustomers,
    getCustomerById,
    createCustomer,
    updCustomer,
    delCustomer
};