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
    dbCreateBrainEvents,
    dbCreateUnmetDemand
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
} = require('./simRuns');
const { seedCategories, seedCustomers, seedBrainRules, seedProducts } = require('./seeding');
const { dbCreateReport } = require('./report');

const dbCreate = async () => {
    await dbCreateCategories();
    await seedCategories();

    await dbCreateProducts();
    await seedProducts();

    await dbCreateCustomers();
    await seedCustomers();

    await dbCreateBrainRules();
    await seedBrainRules();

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
    await dbCreateUnmetDemand();

    await dbCreateReport();
};

module.exports = {
    dbCreate
};