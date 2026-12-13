
import React, { useMemo, useState } from 'react';

import StatCard from '../visualization/StatCard';
import DataTable from '../visualization/DataTable';
import BarChart from '../visualization/BarChart';

import {
    fmtMoney,
    fmtInt,
    fmtDec,
    fmtPct,
    safeDiv
} from '../../utils/format';

import './report.css';
import './InventoryPerformance.css';

const PREVIEW_ROWS = 10;

const InventoryPerformance = ({ report }) => {
    const {
        overview,
        stock_availability: stock,
        expiry_performance: expiry,
        slow_moving_products: slowMoving = [],
        replenishment_performance: replenishment,
        brain_performance: brain,
        closing_inventory: closingInv
    } = report;

    const stockProducts = useMemo(() => {
        return [...(stock.by_product || [])]
            .sort((a, b) => b.unfulfilled_units - a.unfulfilled_units);
    }, [stock.by_product]);

    const stockChart = useMemo(() => ({
        labels: stockProducts
            .slice(0, 10)
            .map(p => p.name),

        datasets: [
            {
                label: 'Unfulfilled units',
                data: stockProducts
                    .slice(0, 10)
                    .map(p => p.unfulfilled_units)
            }
        ]
    }), [stockProducts]);

    const expiryProducts = useMemo(() => {
        return [...(expiry.by_product || [])]
            .sort((a, b) => b.write_off_value - a.write_off_value);
    }, [expiry.by_product]);

    const expiryChart = useMemo(() => ({
        labels: expiryProducts
            .slice(0, 10)
            .map(p => p.name),

        datasets: [
            {
                label: 'Write-off value',
                data: expiryProducts
                    .slice(0, 10)
                    .map(p => p.write_off_value)
            }
        ]
    }), [expiryProducts]);

    const expiryCategoryChart = useMemo(() => ({
        labels: expiry.by_category.map(c => c.category_name),

        datasets: [
            {
                label: 'Write-off value',
                data: expiry.by_category.map(c => c.write_off_value)
            }
        ]
    }), [expiry.by_category]);

    const replenishmentChart = useMemo(() => ({
        labels: replenishment.by_category.map(c => c.name),

        datasets: [
            {
                label: 'Replenishment spending',
                data: replenishment.by_category.map(c => c.total_spend)
            }
        ]
    }), [replenishment.by_category]);

    const closingInventoryChart = useMemo(() => ({
        labels: closingInv.by_category
            .slice()
            .sort((a, b) => b.closing_value - a.closing_value)
            .map(c => c.name),

        datasets: [
            {
                label: 'Closing inventory value',
                data: closingInv.by_category
                    .slice()
                    .sort((a, b) => b.closing_value - a.closing_value)
                    .map(c => c.closing_value)
            }
        ]
    }), [closingInv.by_category]);

    const stockColumns = [
        { key: 'name', header: 'Product' },
        { key: 'category_name', header: 'Category' },
        {
            key: 'requested_units',
            header: 'Requested',
            align: 'right',
            render: r => fmtInt(r.requested_units)
        },
        {
            key: 'allocated_units',
            header: 'Allocated',
            align: 'right',
            render: r => fmtInt(r.allocated_units)
        },
        {
            key: 'unfulfilled_units',
            header: 'Unfulfilled',
            align: 'right',
            render: r => fmtInt(r.unfulfilled_units)
        },
        {
            key: 'unfulfilled_rate',
            header: 'Unfulfilled rate',
            align: 'right',
            render: r => fmtPct(r.unfulfilled_rate)
        },
        {
            key: 'affected_customers',
            header: 'Impacts on customers',
            align: 'right',
            render: r => fmtInt(r.affected_customers)
        },
        {
            key: 'estimated_unfulfilled_value',
            header: 'Estimated value',
            align: 'right',
            render: r => fmtMoney(r.estimated_unfulfilled_value)
        }
    ];

    const expiryColumns = [
        { key: 'name', header: 'Product' },
        { key: 'category_name', header: 'Category' },
        {
            key: 'expired_units',
            header: 'Expired units',
            align: 'right',
            render: r => fmtInt(r.expired_units)
        },
        {
            key: 'write_off_value',
            header: 'Write-off value',
            align: 'right',
            render: r => fmtMoney(r.write_off_value)
        }
    ];

    const slowMovingColumns = [
        { key: 'name', header: 'Product' },
        { key: 'category_name', header: 'Category' },
        {
            key: 'units_sold',
            header: 'Units sold',
            align: 'right',
            render: r => fmtInt(r.units_sold)
        },
        {
            key: 'days_available',
            header: 'Days available',
            align: 'right',
            render: r => fmtInt(r.days_available)
        },
        {
            key: 'sales_velocity',
            header: 'Sales / available day',
            align: 'right',
            render: r => fmtDec(r.sales_velocity)
        },
        {
            key: 'closing_qty',
            header: 'Closing stock',
            align: 'right',
            render: r => fmtInt(r.closing_qty)
        },
        {
            key: 'closing_inventory_value',
            header: 'Closing value',
            align: 'right',
            render: r => fmtMoney(r.closing_inventory_value)
        }
    ];

    const replenishmentColumns = [
        { key: 'name', header: 'Product' },
        {
            key: 'orders',
            header: 'Orders',
            align: 'right',
            render: r => fmtInt(r.orders)
        },
        {
            key: 'units_ordered',
            header: 'Units ordered',
            align: 'right',
            render: r => fmtInt(r.units_ordered)
        },
        {
            key: 'units_received',
            header: 'Units received',
            align: 'right',
            render: r => fmtInt(r.units_received)
        },
        {
            key: 'total_spend',
            header: 'Total spending',
            align: 'right',
            render: r => fmtMoney(r.total_spend)
        }
    ];

    const closingInventoryColumns = [
        { key: 'name', header: 'Product' },
        { key: 'category_name', header: 'Category' },
        {
            key: 'closing_qty',
            header: 'Remaining units',
            align: 'right',
            render: r => fmtInt(r.closing_qty)
        },
        {
            key: 'closing_inventory_value',
            header: 'Inventory value',
            align: 'right',
            render: r => fmtMoney(r.closing_inventory_value)
        }
    ];

    const expiryCategoryColumns = [
        { key: 'category_name', header: 'Category' },
        {
            key: 'expired_units',
            header: 'Expired units',
            align: 'right',
            render: r => fmtInt(r.expired_units)
        },
        {
            key: 'write_off_value',
            header: 'Write-off value',
            align: 'right',
            render: r => fmtMoney(r.write_off_value)
        }
    ];

    const {
        low_stock_decisions: lowStock,
        expiry_warnings: expiryWarnings,
        expiry_actions: expiryActions,
        replenishment_actions: replenishmentActions,
        slow_mover_responses: slowMoverResponses
    } = brain;

    const brainEvents = useMemo(() => [
        ...lowStock.events,
        ...expiryWarnings.events,
        ...expiryActions.events,
        ...replenishmentActions.events,
        ...slowMoverResponses.events
    ].sort((a, b) => {
        if (a.day_num !== b.day_num) {
            return a.day_num - b.day_num;
        }

        return new Date(a.timestamp) - new Date(b.timestamp);
    }), [
        lowStock.events,
        expiryWarnings.events,
        expiryActions.events,
        replenishmentActions.events,
        slowMoverResponses.events
    ]);

    const brainEventColumns = [
        {
            key: 'day_num',
            header: 'Day',
            align: 'right',
            render: r => `Day ${r.day_num}`
        },
        { key: 'product_name', header: 'Product' },
        { key: 'category_name', header: 'Category' },
        { key: 'event', header: 'Condition detected' },
        { key: 'action', header: 'Action taken' },
        { key: 'outcome_message', header: 'Recorded outcome' }
    ];
    
    return (
        <div className='inventory-performance rp'>
            <section className='rp-section'>
                <h3>Inventory overview</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Opening inventory value'
                        value={fmtMoney(overview.opening_value)}
                        sub={`${fmtInt(overview.opening_quantity)} units`}
                    />

                    <StatCard
                        label='Closing inventory value'
                        value={fmtMoney(overview.closing_value)}
                        sub={`${fmtInt(overview.closing_quantity)} units`}
                    />

                    <StatCard
                        label='Units sold'
                        value={fmtInt(overview.total_units_sold)}
                    />

                    <StatCard
                        label='Units received'
                        value={fmtInt(overview.total_units_received)}
                    />

                    <StatCard
                        label='Units expired'
                        value={fmtInt(overview.total_units_expired)}
                    />

                    <StatCard
                        label='Replenishment spending'
                        value={fmtMoney(overview.total_replenishment_spend)}
                    />
                </div>
            </section>

            <section className='rp-section'>
                <h3>Stock availability</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Recorded shortage events'
                        value={fmtInt(stock.summary.occurrences)}
                    />

                    <StatCard
                        label='Recorded requested units'
                        value={fmtInt(stock.summary.requested_units)}
                    />

                    <StatCard
                        label='Recorded unfulfilled units'
                        value={fmtInt(stock.summary.unfulfilled_units)}
                        tone={stock.summary.unfulfilled_units > 0 ? 'bad' : undefined}
                    />

                    <StatCard
                        label='Impacts on customers'
                        value={fmtInt(stock.summary.affected_customers)}
                    />

                    <StatCard
                        label='Estimated unfulfilled value'
                        value={fmtMoney(stock.summary.estimated_unfulfilled_value)}
                    />
                </div>

                <BarChart
                    title='Products with highest recorded unmet demand'
                    data={stockChart}
                    indexAxis='y'
                    yAxisLabel='Product'
                    xAxisLabel='Unfulfilled units'
                    valueFormatter={fmtInt}
                />

                <h4>Stock availability by product</h4>

                <DataTable
                    columns={stockColumns}
                    rows={stockProducts}
                    rowKey={row => row.product_id}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='products'
                />

                <p className='rp-note'>
                    Unmet demand reflects recorded partially unfulfilled requests.
                    It does not represent all lost sales, and estimated value does
                    not account for possible customer substitutions.
                </p>
            </section>

            <section className='rp-section'>
                <h3>Expiry &amp; waste</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Expired units'
                        value={fmtInt(expiry.total_units_expired)}
                    />

                    <StatCard
                        label='Financial write-offs'
                        value={fmtMoney(expiry.total_write_off_value)}
                        tone={expiry.total_write_off_value > 0 ? 'bad' : undefined}
                    />
                </div>

                <BarChart
                    title='Write-off value by product'
                    data={expiryChart}
                    indexAxis='y'
                    yAxisLabel='Product'
                    xAxisLabel='Write-off value (A$)'
                    valueFormatter={fmtMoney}
                />

                <h4>Expiry by product</h4>

                <DataTable
                    columns={expiryColumns}
                    rows={expiryProducts}
                    rowKey={row => row.product_id}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='products'
                />

                <h4>Write-offs by category</h4>

                <BarChart
                    title='Write-off value by category'
                    data={expiryCategoryChart}
                    indexAxis='y'
                    yAxisLabel='Category'
                    xAxisLabel='Write-off value (A$)'
                    valueFormatter={fmtMoney}
                />

                <DataTable
                    columns={expiryCategoryColumns}
                    rows={expiry.by_category}
                    rowKey={row => row.category_name}
                />
            </section>

            <section className='rp-section'>
                <h3>Slow-moving products</h3>

                <p className='rp-note'>
                    Products with the lowest sales velocity among items
                    that retained stock at the end of the simulation.
                    Sales velocity is calculated using observed days
                    with stock remaining or sales recorded.
                </p>

                <DataTable
                    columns={slowMovingColumns}
                    rows={slowMoving}
                    rowKey={row => row.product_id}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='products'
                />

                {slowMoving.length === 0 && (
                    <p className='rp-note'>
                        No slow-moving products were identified.
                    </p>
                )}
            </section>

            <section className='rp-section'>
                <h3>Replenishment performance</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Orders placed'
                        value={fmtInt(replenishment.summary.total_orders)}
                    />

                    <StatCard
                        label='Units ordered'
                        value={fmtInt(replenishment.summary.total_units_ordered)}
                    />

                    <StatCard
                        label='Total replenishment spending'
                        value={fmtMoney(replenishment.summary.total_spend)}
                    />

                    <StatCard
                        label='Orders received'
                        value={`${fmtInt(replenishment.summary.received_orders)} / ${fmtInt(replenishment.summary.total_orders)}`}
                        sub={`${fmtInt(replenishment.summary.pending_orders)} pending`}
                    />
                </div>

                <BarChart
                    title='Replenishment spending by category'
                    data={replenishmentChart}
                    indexAxis='y'
                    yAxisLabel='Category'
                    xAxisLabel='Spending (A$)'
                    valueFormatter={fmtMoney}
                />

                <h4>Replenishment by product</h4>

                <DataTable
                    columns={replenishmentColumns}
                    rows={replenishment.by_product}
                    rowKey={row => row.name}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='products'
                />

                <p className='rp-note'>
                    All recorded replenishment orders were received.
                    The total quantity received matched the quantity ordered.
                </p>
            </section>

            <section className='rp-section'>
                <h3>Closing inventory position</h3>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Remaining inventory'
                        value={fmtInt(closingInv.quantity)}
                        sub='Units at end of Day 60'
                    />

                    <StatCard
                        label='Closing inventory value'
                        value={fmtMoney(closingInv.value)}
                        sub='Valued at unit cost'
                    />
                </div>

                <BarChart
                    title='Closing inventory value by category'
                    data={closingInventoryChart}
                    indexAxis='y'
                    yAxisLabel='Category'
                    xAxisLabel='Inventory value (A$)'
                    valueFormatter={fmtMoney}
                />

                <h4>Products with remaining inventory</h4>

                <DataTable
                    columns={closingInventoryColumns}
                    rows={closingInv.by_product}
                    rowKey={row => row.product_id}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='products'
                />
            </section>

            <section className='rp-section'>
                <h3>Store Brain Operations</h3>

                <h4>Low-stock decisions</h4>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Low-stock events'
                        value={fmtInt(lowStock.total_low_stock_events)}
                    />

                    <StatCard
                        label='Full orders'
                        value={fmtInt(lowStock.full_orders)}
                    />

                    <StatCard
                        label='Partial orders'
                        value={fmtInt(lowStock.partial_orders)}
                    />

                    <StatCard
                        label='Insufficient cash'
                        value={fmtInt(lowStock.insufficient_cash_events)}
                        tone={lowStock.insufficient_cash_events > 0 ? 'bad' : undefined}
                    />

                    <StatCard
                        label='Cash-constrained events'
                        value={fmtInt(lowStock.cash_constrained_events)}
                        tone={lowStock.cash_constrained_events > 0 ? 'bad' : undefined}
                    />
                </div>

                <p className='rp-note'>
                    Cash-constrained events combine partial orders and insufficient-cash
                    events. This is a subtotal, not an additional outcome category.
                </p>
            </section>

            <section>
                <h4>Other operational events</h4>

                <div className='rp-grid-cards'>
                    <StatCard
                        label='Expiry warnings'
                        value={fmtInt(expiryWarnings.total)}
                    />

                    <StatCard
                        label='Expiry actions'
                        value={fmtInt(expiryActions.total)}
                    />

                    <StatCard
                        label='Replenishment actions'
                        value={fmtInt(replenishmentActions.total)}
                    />

                    <StatCard
                        label='Slow-mover responses'
                        value={fmtInt(slowMoverResponses.total)}
                    />
                </div>

                <h4>Operational event log</h4>

                <p className='rp-note'>
                    Recorded Store Brain events showing the condition detected,
                    action taken and outcome. Events are ordered chronologically.
                </p>

                <DataTable
                    columns={brainEventColumns}
                    rows={brainEvents}
                    rowKey={row => row.id}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='events'
                />
            </section>
        </div>
    );
};

export default InventoryPerformance;
