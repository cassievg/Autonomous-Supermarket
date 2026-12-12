const fs = require('fs');
const path = require('path');

fs.mkdirSync(path.join(__dirname, 'data'), { recursive: true });

const express = require('express');
const cors = require('cors');

const { brainRuleRouter } = require('./routes/brainRules');
const { customerRouter } = require('./routes/customers');
const { productRouter, categoryRouter } = require('./routes/products');
const { runRouter } = require('./routes/runs');
const {
    dayRouter,
    txRouter,
    invRouter,
    replenishesRouter,
    brainEventRouter
} = require('./routes/dailies');

const { dbCreate } = require('./db/init');
const { reportsRouter } = require('./routes/reports');

const app = express();

const ALLOWED_ORIGINS = (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map(origin => origin.trim());

app.use(cors({
    origin: ALLOWED_ORIGINS,
    credentials: true
}));
app.use(express.json());

app.use('/api/brainRules', brainRuleRouter);
app.use('/api/customers', customerRouter);
app.use('/api/products', productRouter);
app.use('/api/categories', categoryRouter);
app.use('/api/inventory', invRouter);
app.use('/api/reports', reportsRouter);

app.use('/api/runs', runRouter);

app.use('/api', dayRouter);
app.use('/api', txRouter);
app.use('/api', replenishesRouter);
app.use('/api', brainEventRouter);

app.use('/api', (req, res) => {
    res.status(404).json({ error: 'Route not found.' });
});

app.use((err, req, res, next) => {
    if (err.type === 'entity.parse.failed') {
        return res.status(400).json({ error: 'Invalid JSON body.' });
    };

    console.error(err);
    return res.status(500).json({ error: 'Internal server error' });
});

const run = async () => {
    try {
        await dbCreate();

        const PORT = process.env.PORT || 3000;

        app.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`);
        });
    } catch (err) {
        console.error('DB init failed:', err);
        process.exit(1);
    };
};

run();