import instance from "../libs/request";

const getDaysByRun = async (runId) => {
    const res = await instance.get(`/runs/${runId}/days`);
    return res.data;
};

const getDayById = async (id) => {
    const res = await instance.get(`/days/${id}`);
    return res.data;
};

const getDayByNum = async (runId, dayNum) => {
    const res = await instance.get(`/runs/${runId}/days/${dayNum}`);
    return res.data;
};

const getTxByDay = async (dayId) => {
    const res = await instance.get(`/days/${dayId}/transactions`);
    return res.data;
};

const getTxById = async (id) => {
    const res = await instance.get(`/transactions/${id}`);
    return res.data;
};

const getTxItems = async (id) => {
    const res = await instance.get(`/transactions/${id}/items`);
    return res.data;
};

const getInvSnapshotsByRun = async (runId) => {
    const res = await instance.get(`/runs/${runId}/invSnapshots`);
    return res.data;
};

const getInvSnapshotsByDay = async (dayId) => {
    const res = await instance.get(`/days/${dayId}/invSnapshots`);
    return res.data;
};

const getInvMovementsByRun = async (runId) => {
    const res = await instance.get(`/runs/${runId}/invMovements`);
    return res.data;
};

const getInvMovementsByDay = async (dayId) => {
    const res = await instance.get(`/days/${dayId}/invMovements`);
    return res.data;
};

const getInvLotsByRun = async (runId) => {
    const res = await instance.get(`/runs/${runId}/invLots`);
    return res.data;
};

const getInvLotById = async (id) => {
    const res = await instance.get(`/invLots/${id}`);
    return res.data;
};

const getReplenishesByRun = async (runId) => {
    const res = await instance.get(`/runs/${runId}/replenishments`);
    return res.data;
};

const getReplenishesByDay = async (dayId) => {
    const res = await instance.get(`/days/${dayId}/replenishments`);
    return res.data;
};

const getReplenishById = async (id) => {
    const res = await instance.get(`/replenishments/${id}`);
    return res.data;
};

const getBrainEventsByRun = async (runId) => {
    const res = await instance.get(`/runs/${runId}/brainEvents`);
    return res.data;
};

const getBrainEventsByDay = async (dayId) => {
    const res = await instance.get(`/days/${dayId}/brainEvents`);
    return res.data;
};

const getBrainEventById = async (id) => {
    const res = await instance.get(`/brainEvents/${id}`);
    return res.data;
};

const createDay = async (runId, details) => {
    const res = await instance.post(`/runs/${runId}/days`, details);
    return res.data;
};

const createTx = async (dayId, details) => {
    const res = await instance.post(`/days/${dayId}/transactions`, details);
    return res.data;
};

const createTxItem = async (txId, details) => {
    const res = await instance.post(`/transactions/${txId}/items`, details);
    return res.data;
};

const createInvLot = async (runId, details) => {
    const res = await instance.post(`/runs/${runId}/invLots`, details);
    return res.data;
};

const createInvMovement = async (dayId, details) => {
    const res = await instance.post(`/days/${dayId}/invMovements`, details);
    return res.data;
};

const createInvSnapshot = async (dayId, details) => {
    const res = await instance.post(`/days/${dayId}/invSnapshots`, details);
    return res.data;
};

const createReplenish = async (dayId, details) => {
    const res = await instance.post(`/days/${dayId}/replenishments`, details);
    return res.data;
};

const createBrainEvent = async (dayId, details) => {
    const res = await instance.post(`/days/${dayId}/brainEvents`, details);
    return res.data;
};

export {
    getDaysByRun,
    getDayById,
    getDayByNum,
    getTxByDay,
    getTxById,
    getTxItems,
    getInvSnapshotsByRun,
    getInvSnapshotsByDay,
    getInvMovementsByRun,
    getInvMovementsByDay,
    getInvLotsByRun,
    getInvLotById,
    getReplenishesByRun,
    getReplenishesByDay,
    getReplenishById,
    getBrainEventsByRun,
    getBrainEventsByDay,
    getBrainEventById,
    createDay,
    createBrainEvent,
    createInvLot,
    createInvMovement,
    createInvSnapshot,
    createReplenish,
    createTx,
    createTxItem
};