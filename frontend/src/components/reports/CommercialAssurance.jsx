
import React from 'react';

import StatCard from '../visualization/StatCard';
import DataTable from '../visualization/DataTable';

import {
    fmtMoney,
    fmtInt
} from '../../utils/format';

import './report.css';
import './CommercialAssurance.css';

const CommercialAssurance = ({ run, report }) => {
    if (!report) {
        return (
            <div className='business-assurance rp'>
                <p className='rp-note'>
                    Commercial assurance data is unavailable.
                </p>
            </div>
        );
    }

    const {
        status,
        run_id,
        run_status,
        sections,
        exceptions = []
    } = report;

    const {
        history,
        inventory,
        revenue,
        cash
    } = sections;

    const getStatusLabel = (value) =>
        value === 'PASS' ? 'PASS' : 'FAIL';

    const getStatusClass = (value) =>
        value === 'PASS' ? 'assurance-pass' : 'assurance-fail';

    const historyColumns = [
        { key: 'record_type', header: 'Record type' },
        {
            key: 'count',
            header: 'Records retained',
            align: 'right',
            render: r => fmtInt(r.count)
        }
    ];

    const historyRows = Object.entries(history.record_counts).map(
        ([record, count]) => ({
            record_type: record.replaceAll('_', ' '),
            count
        })
    );

    const inventoryChecks = [
        {
            check: 'Inventory quantity reconciliation',
            status: inventory.inventory_reconciled
        },
        {
            check: 'Transaction items match SOLD movements',
            status: inventory.sales_movement_match
        },
        {
            check: 'Individual inventory lot balances',
            status: inventory.lot_balances_valid
        },
        {
            check: 'No negative inventory snapshots',
            status: inventory.negative_snapshot_count === 0
        }
    ];

    const revenueChecks = [
        {
            check: 'Daily revenue matches transaction totals',
            status: revenue.daily_revenue_match
        },
        {
            check: '60-day revenue reconciliation',
            status: revenue.total_revenue_match
        },
        {
            check: 'Daily transaction counts match',
            status: revenue.daily_transaction_count_match
        },
        {
            check: 'Daily units sold match transaction items',
            status: revenue.daily_units_match
        }
    ];

    const cashChecks = [
        {
            check: 'Opening cash matches Day 0',
            status: cash.opening_cash_matches
        },
        {
            check: 'Daily cash balances reconcile',
            status: cash.daily_cash_match
        },
        {
            check: 'Replenishment orders were affordable',
            status: cash.order_affordability_match
        },
        {
            check: 'Replenishment costs match product costs',
            status: cash.order_cost_match
        }
    ];

    const checkColumns = [
        { key: 'check', header: 'Integrity check' },
        {
            key: 'status',
            header: 'Result',
            align: 'right',
            render: r => (
                <span className={getStatusClass(r.status ? 'PASS' : 'FAIL')}>
                    {getStatusLabel(r.status ? 'PASS' : 'FAIL')}
                </span>
            )
        }
    ];

    const dailyRevenueColumns = [
        {
            key: 'day_num',
            header: 'Day',
            render: r => `Day ${r.day_num}`
        },
        {
            key: 'daily_revenue',
            header: 'Daily revenue',
            align: 'right',
            render: r => fmtMoney(r.daily_revenue)
        },
        {
            key: 'transaction_revenue',
            header: 'Transaction revenue',
            align: 'right',
            render: r => fmtMoney(r.transaction_revenue)
        },
        {
            key: 'revenue_matches',
            header: 'Reconciled',
            align: 'right',
            render: r => getStatusLabel(r.revenue_matches ? 'PASS' : 'FAIL')
        }
    ];

    const dailyCashColumns = [
        {
            key: 'day_num',
            header: 'Day',
            render: r => `Day ${r.day_num}`
        },
        {
            key: 'opening_cash',
            header: 'Opening cash',
            align: 'right',
            render: r => fmtMoney(r.opening_cash)
        },
        {
            key: 'sales_revenue',
            header: 'Sales',
            align: 'right',
            render: r => fmtMoney(r.sales_revenue)
        },
        {
            key: 'replenishment_spending',
            header: 'Replenishment',
            align: 'right',
            render: r => fmtMoney(r.replenishment_spending)
        },
        {
            key: 'actual_closing_cash',
            header: 'Closing cash',
            align: 'right',
            render: r => fmtMoney(r.actual_closing_cash)
        },
        {
            key: 'cash_matches',
            header: 'Reconciled',
            align: 'right',
            render: r => getStatusLabel(r.cash_matches ? 'PASS' : 'FAIL')
        }
    ];

    const hasExceptions = exceptions.length > 0;

    return (
        <div className='business-assurance rp'>

            <section className='rp-section'>
                <h3>Commercial assurance summary</h3>

                <div className='assurance-summary'>
                    <div>
                        <span>Overall integrity status</span>
                        <strong className={getStatusClass(status)}>
                            {getStatusLabel(status)}
                        </strong>
                    </div>

                    <div>
                        <span>Submitted Run ID</span>
                        <strong>#{run_id ?? run?.id}</strong>
                    </div>

                    <div>
                        <span>Run status</span>
                        <strong>{run_status}</strong>
                    </div>
                </div>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='History completeness'
                        value={getStatusLabel(history.status)}
                    />

                    <StatCard
                        label='Inventory reconciliation'
                        value={getStatusLabel(inventory.status)}
                    />

                    <StatCard
                        label='Revenue reconciliation'
                        value={getStatusLabel(revenue.status)}
                    />

                    <StatCard
                        label='Cash reconciliation'
                        value={getStatusLabel(cash.status)}
                    />
                </div>
            </section>

            <section className='rp-section'>
                <h3>1. History completeness</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Operating days retained'
                        value={`${fmtInt(history.retained_days)} / ${fmtInt(history.expected_days)}`}
                    />

                    <StatCard
                        label='Day 0 baseline'
                        value={history.day_zero_retained ? 'Retained' : 'Missing'}
                    />

                    <StatCard
                        label='History status'
                        value={getStatusLabel(history.status)}
                    />
                </div>

                <h4>Retained audit records</h4>

                <DataTable
                    columns={historyColumns}
                    rows={historyRows}
                    rowKey={row => row.record_type}
                />

                <p className='rp-note'>
                    The submitted run retains its daily operating history
                    and associated transaction, inventory, replenishment
                    and Store Brain records for inspection.
                </p>
            </section>

            <section className='rp-section'>
                <h3>2. Inventory reconciliation</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Opening inventory'
                        value={fmtInt(inventory.opening_qty)}
                    />

                    <StatCard
                        label='Units received'
                        value={fmtInt(inventory.received_qty)}
                    />

                    <StatCard
                        label='Units sold'
                        value={fmtInt(inventory.sold_qty)}
                    />

                    <StatCard
                        label='Units expired'
                        value={fmtInt(inventory.expired_qty)}
                    />

                    <StatCard
                        label='Expected closing stock'
                        value={fmtInt(inventory.expected_closing_qty)}
                    />

                    <StatCard
                        label='Recorded closing stock'
                        value={fmtInt(inventory.closing_qty)}
                    />
                </div>

                <div className='assurance-equation'>
                    <strong>Opening stock + received − sold − expired = closing stock</strong>

                    <p>
                        {fmtInt(inventory.opening_qty)} + {fmtInt(inventory.received_qty)}
                        {' − '}{fmtInt(inventory.sold_qty)}
                        {' − '}{fmtInt(inventory.expired_qty)}
                        {' = '}{fmtInt(inventory.expected_closing_qty)}
                    </p>
                </div>

                <h4>Inventory integrity checks</h4>

                <DataTable
                    columns={checkColumns}
                    rows={inventoryChecks}
                    rowKey={row => row.check}
                />

                <p className='rp-note'>
                    Inventory movements are reconciled against recorded
                    transaction items and individual inventory lot balances.
                </p>
            </section>

            <section className='rp-section'>
                <h3>3. Revenue reconciliation</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Daily revenue total'
                        value={fmtMoney(revenue.daily_revenue)}
                    />

                    <StatCard
                        label='Recorded transaction revenue'
                        value={fmtMoney(revenue.transaction_revenue)}
                    />

                    <StatCard
                        label='Revenue reconciliation'
                        value={getStatusLabel(revenue.total_revenue_match ? 'PASS' : 'FAIL')}
                    />
                </div>

                <h4>Revenue integrity checks</h4>

                <DataTable
                    columns={checkColumns}
                    rows={revenueChecks}
                    rowKey={row => row.check}
                />

                <h4>Daily revenue verification</h4>

                <DataTable
                    columns={dailyRevenueColumns}
                    rows={revenue.daily_checks}
                    rowKey={row => row.day_num}
                    previewRows={10}
                    expandable
                    expandLabel='days'
                />

                <p className='rp-note'>
                    Daily revenue is compared with the sum of recorded
                    transaction totals. The 60-day revenue figure is
                    independently checked against the transaction history.
                </p>
            </section>

            <section className='rp-section'>
                <h3>4. Operating cash reconciliation</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Opening operating cash'
                        value={fmtMoney(cash.opening_cash)}
                    />

                    <StatCard
                        label='Closing operating cash'
                        value={fmtMoney(cash.closing_cash)}
                    />

                    <StatCard
                        label='Opening cash verification'
                        value={getStatusLabel(cash.opening_cash_matches ? 'PASS' : 'FAIL')}
                    />
                </div>

                <div className='assurance-equation'>
                    <strong>Opening cash + sales − replenishment spending = closing cash</strong>
                    <p>
                        Each day's cash position is reconciled using its
                        recorded sales and replenishment orders.
                    </p>
                </div>

                <h4>Cash integrity checks</h4>

                <DataTable
                    columns={checkColumns}
                    rows={cashChecks}
                    rowKey={row => row.check}
                />

                <h4>Daily cash verification</h4>

                <DataTable
                    columns={dailyCashColumns}
                    rows={cash.daily_checks}
                    rowKey={row => row.day_num}
                    previewRows={10}
                    expandable
                    expandLabel='days'
                />

                <p className='rp-note'>
                    Replenishment affordability is checked sequentially,
                    using the cash available immediately before each
                    order was placed.
                </p>
            </section>

            <section className='rp-section'>
                <h3>Integrity exceptions</h3>

                {hasExceptions ? (
                    <div className='assurance-exceptions'>
                        <p>
                            The following integrity exceptions were
                            identified during the audit:
                        </p>

                        <ul>
                            {exceptions.map((exception, index) => (
                                <li key={index}>{exception}</li>
                            ))}
                        </ul>
                    </div>
                ) : (
                    <div className='assurance-no-exceptions'>
                        <strong>No integrity exceptions identified.</strong>
                        <p>
                            All completed assurance checks passed for
                            the submitted simulation run.
                        </p>
                    </div>
                )}
            </section>

        </div>
    );
};

export default CommercialAssurance;
