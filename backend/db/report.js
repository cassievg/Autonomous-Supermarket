const sqlite3 = require('sqlite3');

const reportDb = new sqlite3.Database('./data/report.db');

const dbCreateReport = () => {
    return new Promise((resolve, reject) => {
        reportDb.run(
            `CREATE TABLE IF NOT EXISTS reports (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                run_id INTEGER NOT NULL CHECK (run_id > 0),
                finding_number INTEGER NOT NULL CHECK (finding_number BETWEEN 1 AND 3),
                title TEXT NOT NULL CHECK (TRIM(title) <> ''),
                observation TEXT NOT NULL CHECK (TRIM(observation) <> ''),
                diagnosis TEXT NOT NULL CHECK (TRIM(diagnosis) <> ''),
                business_implication TEXT NOT NULL CHECK (TRIM(business_implication) <> ''),
                recommendation TEXT NOT NULL CHECK (TRIM(recommendation) <> ''),
                model_limitations TEXT,
                
                UNIQUE(run_id, finding_number)
            )`, 
            (err) => { err ? reject(err) : resolve() }
        )
    });
};

module.exports = {
    reportDb,
    dbCreateReport
};
