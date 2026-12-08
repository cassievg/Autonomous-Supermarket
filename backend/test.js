const {
    genBaskets
} = require('./engine/daily/runDay');

const { MISSION } = require('./services/variables/variables');

const inv = [
    {
        product: {
            product_id: 1,
            name: 'Milk',
            category_name: 'Dairy & Chilled'
        },
        availableQty: 3,
        lots: [
            { id: 101, product_id: 1, remaining_qty: 2, expiry_day_num: 3 },
            { id: 102, product_id: 1, remaining_qty: 1, expiry_day_num: 5 }
        ]
    },
    {
        product: {
            product_id: 2,
            name: 'Bread',
            category_name: 'Bakery & Ready-to-Eat'
        },
        availableQty: 2,
        lots: [
            { id: 201, product_id: 2, remaining_qty: 2, expiry_day_num: 4 }
        ]
    }
];

const customers = [
    {
        id: 1,
        shopping_mission: 'MEAL FOR TONIGHT',
        preferred_category_name: 'Dairy & Chilled',
        timestamp: '08:30:00'
    },
    {
        id: 2,
        shopping_mission: 'MEAL FOR TONIGHT',
        preferred_category_name: 'Bakery & Ready-to-Eat',
        timestamp: '09:15:00'
    }
];

const testBasket = async () => {
    const result = await genBaskets(customers, inv);

    console.dir(result, { depth: null });

    console.log('Remaining inventory:');

    for (const item of inv) {
        console.log(
            item.product.name,
            item.availableQty
        );
    }
};

testBasket().catch(err => {
    console.error(err);
});