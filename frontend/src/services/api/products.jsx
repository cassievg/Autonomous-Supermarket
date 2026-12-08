import instance from "../libs/request";

const getCategories = async () => {
    const res = await instance.get('/categories/');
    return res.data;
};

const getCategoryById = async (id) => {
    const res = await instance.get(`/categories/${id}`);
    return res.data;
};

const createCategory = async (details) => {
    const res = await instance.post('/categories/', details);
    return res.data;
};

const updCategory = async (details) => {
    const res = await instance.put(`/categories/${details.id}`, details);
    return res.data;
};

const delCategory = async (id) => {
    const res = await instance.delete(`/categories/${id}`);
    return res.data;
};

const getProducts = async (active) => {
    const res = await instance.get('/products/', { params: { active } });
    return res.data;
};

const getProductById = async (id) => {
    const res = await instance.get(`/products/${id}`);
    return res.data;
};

const createProduct = async (details) => {
    const res = await instance.post('/products/', details);
    return res.data;
};

const updProduct = async (details) => {
    const res = await instance.put(`/products/${details.id}`, details);
    return res.data;
};

const delProduct = async (id) => {
    const res = await instance.delete(`/products/${id}`);
    return res.data;
};

export {
    getCategories,
    getCategoryById,
    createCategory,
    updCategory,
    delCategory,
    getProducts,
    getProductById,
    createProduct,
    updProduct,
    delProduct
};