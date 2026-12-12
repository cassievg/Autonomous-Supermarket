const sqlite3 = require('sqlite3');

const brainDb = new sqlite3.Database('./data/brain.db');

const dbCreateBrainRules = () => {
    return new Promise((resolve, reject) => {
        brainDb.run(
            `CREATE TABLE IF NOT EXISTS brainRules (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                min_stock INTEGER NOT NULL CHECK (min_stock >= 0),
                close_to_expiry INTEGER NOT NULL CHECK (close_to_expiry >= 0),
                target_stock INTEGER NOT NULL CHECK (target_stock >= 0),
                slow_mover_days INTEGER NOT NULL DEFAULT 7 CHECK (slow_mover_days > 0),
                slow_mover_cover INTEGER NOT NULL DEFAULT 14 CHECK (slow_mover_cover > 0),
                active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1))
            )`, 
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

module.exports = {
    brainDb,
    dbCreateBrainRules
};
