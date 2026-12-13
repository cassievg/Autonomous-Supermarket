import React, { useEffect, useState } from 'react';

import {
    fmtMoney,
    fmtInt
} from '../../utils/format';

import { getDailyReport } from '../../services/api/reports';

import StatCard from '../visualization/StatCard';
import DataTable from '../visualization/DataTable';

import './report.css';
import './DailyOperations.css';

const PREVIEW_ROWS = 10;

const ReportSection = ({ title, description, children }) => (
    <section className='daily-section'>
        <div className='daily-section-heading'>
            <h3>{title}</h3>
            {description && <p>{description}</p>}
        </div>

        {children}
    </section>
);

const EmptyMessage = ({ message }) => (
    <p className='daily-empty'>{message}</p>
);

const DailyOperations = ({ run }) => {
    const [selectedDay, setSelectedDay] = useState(1);
    const [dailyReport, setDailyReport] = useState(null);

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        let cancelled = false;

        const fetchDailyReport = async () => {
            try {
                setLoading(true);
                setError('');

                const data = await getDailyReport(
                    run.id,
                    selectedDay
                );

                if (!cancelled) {
                    setDailyReport(data);
                };
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.response?.data?.error ||
                        'Failed to load daily report.'
                    );
                    setDailyReport(null);
                };
            } finally {
                if (!cancelled) {
                    setLoading(false);
                };
            };
        };

        fetchDailyReport();

        return () => {
            cancelled = true;
        };
    }, [run.id, selectedDay]);

    const inventoryMovementColumns = [
        {
            key: 'timestamp',
            header: 'Time'
        },
        {
            key: 'product_id',
            header: 'Product ID',
            align: 'right',
            render: r => `#${r.product_id}`
        },
        {
            key: 'lot_id',
            header: 'Lot ID',
            align: 'right',
            render: r => `#${r.lot_id}`
        },
        {
            key: 'movement_type',
            header: 'Movement'
        },
        {
            key: 'qty_change',
            header: 'Quantity',
            align: 'right',
            render: r => fmtInt(r.qty_change)
        }
    ];

    const replenishmentOrderColumns = [
        {
            key: 'id',
            header: 'Order',
            render: r => `#${r.id}`
        },
        {
            key: 'product_id',
            header: 'Product ID',
            render: r => `#${r.product_id}`
        },
        {
            key: 'qty_ordered',
            header: 'Quantity',
            align: 'right',
            render: r => fmtInt(r.qty_ordered)
        },
        {
            key: 'total_cost',
            header: 'Order Cost',
            align: 'right',
            render: r => fmtMoney(r.total_cost)
        },
        {
            key: 'reason',
            header: 'Reason'
        },
        {
            key: 'expected_delivery_day_num',
            header: 'Expected Delivery',
            render: r => `Day ${r.expected_delivery_day_num}`
        },
        {
            key: 'status',
            header: 'Status'
        }
    ];

    const replenishmentDeliveryColumns = [
        {
            key: 'id',
            header: 'Order',
            render: r => `#${r.id}`
        },
        {
            key: 'product_id',
            header: 'Product ID',
            render: r => `#${r.product_id}`
        },
        {
            key: 'qty_ordered',
            header: 'Quantity',
            align: 'right',
            render: r => fmtInt(r.qty_ordered)
        },
        {
            key: 'total_cost',
            header: 'Order Cost',
            align: 'right',
            render: r => fmtMoney(r.total_cost)
        },
        {
            key: 'expected_delivery_day_num',
            header: 'Expected Day',
            render: r => `Day ${r.expected_delivery_day_num}`
        }
    ];
    
    const brainEventColumns = [
        {
            key: 'timestamp',
            header: 'Time'
        },
        {
            key: 'product_id',
            header: 'Product ID',
            render: r => r.product_id ? `#${r.product_id}` : 'N/A'
        },
        {
            key: 'event',
            header: 'Event'
        },
        {
            key: 'action',
            header: 'Action'
        },
        {
            key: 'outcome_message',
            header: 'Outcome'
        }
    ];

    const unmetDemandColumns = [
        {
            key: 'customer_id',
            header: 'Customer ID',
            render: r => `#${r.customer_id}`
        },
        {
            key: 'product_id',
            header: 'Product ID',
            render: r => `#${r.product_id}`
        },
        {
            key: 'requested_qty',
            header: 'Requested',
            align: 'right',
            render: r => fmtInt(r.requested_qty)
        },
        {
            key: 'allocated_qty',
            header: 'Allocated',
            align: 'right',
            render: r => fmtInt(r.allocated_qty)
        },
        {
            key: 'unfulfilled_qty',
            header: 'Unfulfilled',
            align: 'right',
            render: r => fmtInt(r.unfulfilled_qty)
        }
    ];

    return (
        <div className='daily-operations rp'>
            <div className='daily-operations-header'>
                <div>
                    <h3>Daily Operations</h3>
                    <p>
                        Operational history for Run #{run.id}.
                    </p>
                </div>

                <div className='daily-day-selector'>
                    <label htmlFor='daily-day-select'>
                        Select Day
                    </label>

                    <select
                        id='daily-day-select'
                        value={selectedDay}
                        onChange={(e) => {
                            setSelectedDay(Number(e.target.value));
                        }}
                    >
                        {Array.from({ length: 60 }, (_, i) => (
                            <option key={i + 1} value={i + 1}>
                                Day {i + 1}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {loading && (
                <p>Loading Day {selectedDay}...</p>
            )}

            {error && (
                <p>{error}</p>
            )}

            {dailyReport && !loading && !error && (
                <div className='daily-report-content'>
                    <div className='daily-report-heading'>
                        <div>
                            <p>OPERATIONAL SUMMARY</p>
                            <h2>
                                Day {dailyReport.day.day_num} — {dailyReport.day.day_name}
                            </h2>
                        </div>
                    </div>

                    <div className='rp-grid-cards'>
                        <StatCard
                            label='Customers'
                            value={fmtInt(dailyReport.businessActivity.customers)}
                        />

                        <StatCard
                            label='Transactions'
                            value={fmtInt(dailyReport.businessActivity.transactions)}
                        />

                        <StatCard
                            label='Units Sold'
                            value={fmtInt(dailyReport.businessActivity.units_sold)}
                        />

                        <StatCard
                            label='Revenue'
                            value={fmtMoney(dailyReport.businessActivity.revenue)}
                        />

                        <StatCard
                            label='COGS'
                            value={fmtMoney(dailyReport.businessActivity.cogs)}
                        />

                        <StatCard
                            label='Gross Profit'
                            value={fmtMoney(dailyReport.businessActivity.gross_profit)}
                        />

                        <StatCard
                            label='Write-offs'
                            value={fmtMoney(dailyReport.day.write_off)}
                            tone={dailyReport.day.write_off > 0 ? 'bad' : undefined}
                        />
                    </div>

                    <ReportSection
                        title='Business Activity'
                        description='Individual customer transactions recorded during the day.'
                    >
                        {dailyReport.businessActivity.transaction_details.length === 0 ? (
                            <EmptyMessage message='No transactions were recorded today.' />
                        ) : (
                            <div className='daily-table-wrapper'>
                                <table className='daily-table'>
                                    <thead>
                                        <tr>
                                            <th>Transaction</th>
                                            <th>Time</th>
                                            <th>Customer ID</th>
                                            <th>Sales</th>
                                            <th>COGS</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {dailyReport.businessActivity.transaction_details.map(tx => (
                                            <tr key={tx.id}>
                                                <td>#{tx.id}</td>
                                                <td>{tx.timestamp}</td>
                                                <td>#{tx.customer_id}</td>
                                                <td>{fmtMoney(tx.total_price)}</td>
                                                <td>{fmtMoney(tx.total_cogs)}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </ReportSection>

                    <ReportSection
                        title='Inventory Movements'
                        description='Recorded inventory changes throughout the selected operating day.'
                    >
                        <div className='rp-grid-cards'>
                            <StatCard
                                label='Opening inventory'
                                value={fmtInt(dailyReport.inventoryMovements.opening_qty)}
                                sub='Units at start of day'
                            />

                            <StatCard
                                label='Units received'
                                value={fmtInt(dailyReport.inventoryMovements.received_qty)}
                                sub='Replenishment deliveries'
                            />

                            <StatCard
                                label='Units sold'
                                value={fmtInt(dailyReport.inventoryMovements.sold_qty)}
                            />

                            <StatCard
                                label='Units expired'
                                value={fmtInt(dailyReport.inventoryMovements.expired_qty)}
                                tone={dailyReport.inventoryMovements.expired_qty > 0 ? 'bad' : undefined}
                            />

                            <StatCard
                                label='Closing inventory'
                                value={fmtInt(dailyReport.inventoryMovements.closing_qty)}
                                sub='Units at end of day'
                            />
                        </div>

                        <h4>Inventory movement history</h4>

                        {dailyReport.inventoryMovements.movements.length === 0 ? (
                            <EmptyMessage message='No inventory movements were recorded today.' />
                        ) : (
                            <DataTable
                                columns={inventoryMovementColumns}
                                rows={dailyReport.inventoryMovements.movements}
                                rowKey={row => row.id}
                                previewRows={PREVIEW_ROWS}
                                expandable
                                expandLabel='movements'
                            />
                        )}

                        <p className='rp-note'>
                            Inventory movements include replenishment receipts, customer sales
                            and expired stock removals. Negative quantities represent stock
                            leaving inventory.
                        </p>
                    </ReportSection>

                    <ReportSection
                        title='Replenishment Activity'
                        description='Orders placed by the Store Brain and deliveries received during the selected operating day.'
                    >
                        <div className='rp-grid-cards'>
                            <StatCard
                                label='Orders placed'
                                value={fmtInt(dailyReport.replenishment.total_orders)}
                            />

                            <StatCard
                                label='Units ordered'
                                value={fmtInt(dailyReport.replenishment.total_ordered)}
                            />

                            <StatCard
                                label='Units received'
                                value={fmtInt(dailyReport.replenishment.total_received)}
                            />

                            <StatCard
                                label='Order spending'
                                value={fmtMoney(dailyReport.replenishment.total_spending)}
                            />

                            <StatCard
                                label='Pending orders'
                                value={fmtInt(dailyReport.replenishment.pending_orders.length)}
                            />
                        </div>

                        <h4>Orders placed today</h4>

                        {dailyReport.replenishment.orders.length === 0 ? (
                            <EmptyMessage message='No replenishment orders were placed today.' />
                        ) : (
                            <DataTable
                                columns={replenishmentOrderColumns}
                                rows={dailyReport.replenishment.orders}
                                rowKey={row => row.id}
                                previewRows={PREVIEW_ROWS}
                                expandable
                                expandLabel='orders'
                            />
                        )}

                        <h4>Deliveries received today</h4>

                        {dailyReport.replenishment.deliveries.length === 0 ? (
                            <EmptyMessage message='No deliveries were received today.' />
                        ) : (
                            <DataTable
                                columns={replenishmentDeliveryColumns}
                                rows={dailyReport.replenishment.deliveries}
                                rowKey={row => row.id}
                                previewRows={PREVIEW_ROWS}
                                expandable
                                expandLabel='deliveries'
                            />
                        )}

                        <p className='rp-note'>
                            Replenishment costs are deducted when orders are placed.
                            Deliveries are received according to the replenishment lead time.
                            Orders placed today may therefore be received on a later operating day.
                        </p>
                    </ReportSection>

                    <ReportSection
                        title='Store Brain Activity'
                        description='Autonomous inventory monitoring, operational decisions and recorded outcomes during the selected day.'
                    >
                        <div className='rp-grid-cards'>
                            <StatCard
                                label='Total events'
                                value={fmtInt(dailyReport.brainActivity.total_events)}
                            />

                            <StatCard
                                label='Restock events'
                                value={fmtInt(
                                    dailyReport.brainActivity.summary['PRODUCT SUPPLY RECEIVED'] || 0
                                )}
                            />

                            <StatCard
                                label='Low-stock events'
                                value={fmtInt(
                                    dailyReport.brainActivity.summary['ROP REACHED'] || 0
                                )}
                            />

                            <StatCard
                                label='Stockout events'
                                value={fmtInt(
                                    dailyReport.brainActivity.summary['STOCKOUT DETECTED'] || 0
                                )}
                            />

                            <StatCard
                                label='Expiry warnings'
                                value={fmtInt(
                                    dailyReport.brainActivity.summary['EXPIRING PRODUCT DETECTED'] || 0
                                )}
                            />

                            <StatCard
                                label='Expired products'
                                value={fmtInt(
                                    dailyReport.brainActivity.summary['EXPIRED PRODUCT DETECTED'] || 0
                                )}
                            />

                            <StatCard
                                label='Slow-mover detections'
                                value={fmtInt(
                                    dailyReport.brainActivity.summary['SLOW MOVER DETECTED'] || 0
                                )}
                            />
                        </div>

                        <h4>Store Brain event history</h4>

                        {dailyReport.brainActivity.events.length === 0 ? (
                            <EmptyMessage message='No Store Brain events were recorded today.' />
                        ) : (
                            <DataTable
                                columns={brainEventColumns}
                                rows={dailyReport.brainActivity.events}
                                rowKey={row => row.id}
                                previewRows={PREVIEW_ROWS}
                                expandable
                                expandLabel='events'
                            />
                        )}

                        <p className='rp-note'>
                            Store Brain events record detected inventory conditions,
                            autonomous actions and their resulting outcomes. Events may
                            include unsuccessful replenishment attempts caused by
                            insufficient operating cash.
                        </p>
                    </ReportSection>

                    <ReportSection
                        title='Unmet Demand'
                        description='Customer product requests that could not be completely fulfilled due to insufficient available inventory.'
                    >
                        <div className='rp-grid-cards'>
                            <StatCard
                                label='Customer requests'
                                value={fmtInt(dailyReport.unmetDemand.total_requests)}
                            />

                            <StatCard
                                label='Units requested'
                                value={fmtInt(dailyReport.unmetDemand.requested_qty)}
                            />

                            <StatCard
                                label='Units allocated'
                                value={fmtInt(dailyReport.unmetDemand.allocated_qty)}
                            />

                            <StatCard
                                label='Units unfulfilled'
                                value={fmtInt(dailyReport.unmetDemand.unfulfilled_qty)}
                                tone={dailyReport.unmetDemand.unfulfilled_qty > 0 ? 'bad' : undefined}
                            />
                        </div>

                        <h4>Unfulfilled customer requests</h4>

                        {dailyReport.unmetDemand.records.length === 0 ? (
                            <EmptyMessage message='All recorded customer product requests were fulfilled.' />
                        ) : (
                            <DataTable
                                columns={unmetDemandColumns}
                                rows={dailyReport.unmetDemand.records}
                                rowKey={row => row.id}
                                previewRows={PREVIEW_ROWS}
                                expandable
                                expandLabel='requests'
                            />
                        )}

                        <p className='rp-note'>
                            Unfulfilled quantities represent customer demand that could not
                            be satisfied from available inventory. These quantities are not
                            included in recorded sales.
                        </p>
                    </ReportSection>

                    <ReportSection
                        title='Financial Position'
                        description='Daily operating cash movement and inventory valuation.'
                    >
                        <div className='rp-grid-cards'>
                            <StatCard
                                label='Opening cash'
                                value={fmtMoney(dailyReport.financialPosition.opening_cash)}
                            />

                            <StatCard
                                label='Sales revenue'
                                value={fmtMoney(dailyReport.financialPosition.sales)}
                            />

                            <StatCard
                                label='Replenishment spending'
                                value={fmtMoney(dailyReport.financialPosition.replenishment_spending)}
                            />

                            <StatCard
                                label='Closing cash'
                                value={fmtMoney(dailyReport.financialPosition.closing_cash)}
                            />

                            <StatCard
                                label='Opening inventory value'
                                value={fmtMoney(dailyReport.financialPosition.opening_inventory_value)}
                            />

                            <StatCard
                                label='Closing inventory value'
                                value={fmtMoney(dailyReport.financialPosition.closing_inventory_value)}
                            />
                        </div>

                        <h4>Operating cash reconciliation</h4>

                        <div className='rp-note'>
                            <p>
                                Opening cash + sales revenue - replenishment spending
                                = closing cash.
                            </p>

                            <strong>
                                {fmtMoney(dailyReport.financialPosition.opening_cash)}
                                {' + '}
                                {fmtMoney(dailyReport.financialPosition.sales)}
                                {' - '}
                                {fmtMoney(dailyReport.financialPosition.replenishment_spending)}
                                {' = '}
                                {fmtMoney(dailyReport.financialPosition.closing_cash)}
                            </strong>
                        </div>

                        <p className='rp-note'>
                            Inventory values are calculated using recorded inventory quantities
                            and unit costs. Replenishment spending is deducted when orders
                            are placed, rather than when deliveries arrive.
                        </p>
                    </ReportSection>
                </div>
            )}
        </div>
    );
};

export default DailyOperations;
