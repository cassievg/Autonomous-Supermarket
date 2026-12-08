const {
    dbCreateBrainRules
} = require('./brain');

const {
    dbCreateDays,
    dbCreateInvMovements,
    dbCreateInvSnapshots,
    dbCreateInvLots,
    dbCreateTx,
    dbCreateTxItems,
    dbCreateReplenishes,
    dbCreateBrainEvents
} = require('./dailyData')

const {
    dbCreateCustomers
} = require('./customers')

const {
    dbCreateCategories,
    dbCreateProducts
} = require('./products')

const {
    dbCreateRunProducts,
    dbCreateRunCusts,
    dbCreateRunBrainRules,
    dbCreateRuns
} = require('./simRuns')

const dbCreate = async () => {
    await dbCreateCategories();
    await dbCreateProducts();
    await dbCreateCustomers();
    await dbCreateBrainRules();

    await dbCreateRuns();
    await dbCreateRunProducts();
    await dbCreateRunCusts();
    await dbCreateRunBrainRules();

    await dbCreateDays();
    await dbCreateInvLots();
    await dbCreateInvMovements();
    await dbCreateInvSnapshots();
    await dbCreateTx();
    await dbCreateTxItems();
    await dbCreateReplenishes();
    await dbCreateBrainEvents();
};

module.exports = {
    dbCreate
};