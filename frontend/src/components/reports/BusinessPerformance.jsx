import React, { useMemo, useState } from 'react';

import StatCard from '../visualization/StatCard';
import DataTable, { AutoTable } from './DataTable';
import LineChart from '../visualization/LineChart';
import {
    fmtMoney,
    fmtInt,
    fmtDec,
    fmtPct,
    safeDiv
} from '../../utils/format';

import './report.css';
import BarChart from '../visualization/BarChart';

const isWeekend = (name) =>
    ['SATURDAY', 'SUNDAY'].includes(String(name).toUpperCase());

const PREVIEW_ROWS = 15;

const COMPARE_ROWS = [
    { label: 'Days', get: s => s.days, fmt: fmtInt },
    { label: 'Customers', get: s => s.total_customers, fmt: fmtInt },
    { label: 'Transactions', get: s => s.total_tx, fmt: fmtInt },
    { label: 'Units sold', get: s => s.total_units_sold, fmt: fmtInt },
    { label: 'Sales revenue', get: s => s.sales_revenue, fmt: fmtMoney },
    { label: 'COGS', get: s => s.total_cogs, fmt: fmtMoney },
    { label: 'Gross profit', get: s => s.gross_profit, fmt: fmtMoney },
    { label: 'Avg customers / day', get: s => s.average_customers, fmt: v => fmtDec(v), compare: true },
    { label: 'Avg revenue / day', get: s => safeDiv(s.sales_revenue, s.days), fmt: fmtMoney, compare: true },
    { label: 'Avg basket size (units)', get: s => s.average_basket_size, fmt: v => fmtDec(v), compare: true },
    { label: 'Avg transaction value', get: s => s.average_transaction_val, fmt: fmtMoney, compare: true }
];

const BusinessPerformance = (props) => {
    const {
        run,
        report
    } = props;

    const {
        summary,
        customer_activity: activity,
        product_performance: products = [],
        category_performance: categories = [],
        top_selling_products: topProducts = [],
        weak_selling_products: weakProducts = []
    } = report;

    const [sortKey, setSortKey] = useState('unitsSold');
    const [onlyUnsold, setOnlyUnsold] = useState(false);

    const allDays = run.days || [];
    const dayZero = allDays.find(d => d.day_num === 0);

    const dailyRevenueData = useMemo(() => ({
        labels: allDays
            .filter(day => day.day_num >= 1)
            .map(day => `Day ${day.day_num}`),
        datasets: [
            {
                label: 'Sales Revenue',
                data: allDays
                    .filter(day => day.day_num >= 1)
                    .map(day => day.total_sales),
                borderColor: '#1976d2',
                backgroundColor: 'rgba(25, 118, 210, 0.15)',
                borderWidth: 2,
                pointRadius: 3,
                pointHoverRadius: 6,
                tension: 0.3,
                fill: true
            }
        ]
    }), [allDays]);

    const unsoldProducts = useMemo(
        () => products.filter(p => p.unitsSold === 0),
        [products]
    );

    const unsoldCategories = useMemo(
        () => categories.filter(c => c.unitsSold === 0),
        [categories]
    );

    const productRows = useMemo(() => {
        const rows = onlyUnsold ? [...unsoldProducts] : [...products];

        rows.sort((a, b) =>
            (b[sortKey] - a[sortKey]) || a.name.localeCompare(b.name)
        );

        return rows;
    }, [products, unsoldProducts, onlyUnsold, sortKey]);

    const afterWriteOff = summary.gross_profit - summary.expired_value;

    const revenueByCategory = {
        labels: [...categories]
            .sort((a, b) => b.grossProfit - a.grossProfit)
            .map(c => c.categoryName),
        datasets: [
            {
                label: 'Sales Revenue',
                data: categories.map(c => c.revenue)
            }
        ]
    };

    const grossByCategory = {
        labels: [...categories]
            .sort((a, b) => b.grossProfit - a.grossProfit)
            .map(c => c.categoryName),

        datasets: [
            {
                label: 'Gross Profit',
                data: [...categories]
                    .sort((a, b) => b.grossProfit - a.grossProfit)
                    .map(c => c.grossProfit)
            }
        ]
    };

    const topSellingProducts = {
        labels: [...topProducts]
            .map(p => p.name),

        datasets: [
            {
                label: 'Units Sold',
                data: [...topProducts]
                    .map(p => p.unitsSold),
            }
        ]
    };

    const weakSellingProducts = {
        labels: [...weakProducts]
            .map(p => p.name),

        datasets: [
            {
                label: 'Units Sold',
                data: [...weakProducts]
                    .map(p => p.unitsSold),
            }
        ]
    };    

    const visitsByType = {
        labels: [...activity.byType]
            .map(c => c.segment),

        datasets: [
            {
                label: 'Customer Visits',
                data: [...activity.byType]
                    .map(c => c.visits)
            }
        ]
    };

    const visitsByMission = {
        labels: [...activity.byMission]
            .map(m => m.segment),

        datasets: [
            {
                label: 'Customer Visits',
                data: [...activity.byMission]
                    .map(m => m.visits)
            }
        ]
    };

    const dailyCustomerVisits = {
        labels: activity.daily.map(d => `Day ${d.dayNum}`),

        datasets: [
            {
                label: 'Customer Visits',
                data: activity.daily.map(d => d.visits),
                borderWidth: 2,
                tension: 0.3
            }
        ]
    };

    const compareColumns = [
        { key: 'label', header: 'Measure' },
        {
            key: 'weekdays',
            header: 'Weekdays',
            align: 'right',
            render: row => row.fmt(row.get(summary.weekdays))
        },
        {
            key: 'weekends',
            header: 'Weekends',
            align: 'right',
            render: row => row.fmt(row.get(summary.weekends))
        },
        {
            key: 'diff',
            header: 'Weekend vs weekday',
            align: 'right',
            render: row => {
                if (!row.compare) return '';

                const base = row.get(summary.weekdays);
                const diff = safeDiv(row.get(summary.weekends) - base, base);

                return `${diff >= 0 ? '+' : ''}${(diff * 100).toFixed(1)}%`;
            }
        }
    ];

    const categoryColumns = [
        { key: 'categoryName', header: 'Category' },
        { key: 'productCount', header: 'Products', align: 'right', render: r => fmtInt(r.productCount) },
        { key: 'unitsSold', header: 'Units sold', align: 'right', render: r => fmtInt(r.unitsSold) },
        { key: 'revenue', header: 'Revenue', align: 'right', render: r => fmtMoney(r.revenue) },
        { key: 'cogs', header: 'COGS', align: 'right', render: r => fmtMoney(r.cogs) },
        { key: 'grossProfit', header: 'Gross profit', align: 'right', render: r => fmtMoney(r.grossProfit) },
        { key: 'margin', header: 'Margin', align: 'right', render: r => (r.revenue > 0 ? fmtPct(safeDiv(r.grossProfit, r.revenue)) : '-') }
    ];

    const productColumns = [
        { key: 'name', header: 'Product' },
        { key: 'categoryName', header: 'Category' },
        { key: 'unitsSold', header: 'Units Sold', align: 'right', render: r => fmtInt(r.unitsSold) },
        { key: 'revenue', header: 'Revenue', align: 'right', render: r => fmtMoney(r.revenue) },
        { key: 'grossProfit', header: 'Gross profit', align: 'right', render: r => fmtMoney(r.grossProfit) }
    ];

    return (
        <div className='rp'>
            <section className='rp-section'>
                <h3>Store performance</h3>

                <div className='rp-grid-cards'>
                    <StatCard label='Total customers' value={fmtInt(summary.total_customers)} />
                    <StatCard label='Transactions' value={fmtInt(summary.total_tx)} />
                    <StatCard label='Units sold' value={fmtInt(summary.total_units_sold)} />
                    <StatCard label='Sales revenue' value={fmtMoney(summary.sales_revenue)} />
                    <StatCard label='COGS' value={fmtMoney(summary.total_cogs)} />
                    <StatCard
                        label='Gross profit'
                        value={fmtMoney(summary.gross_profit)}
                        sub={`${fmtPct(safeDiv(summary.gross_profit, summary.sales_revenue))} margin`}
                    />
                    <StatCard
                        label='Expiry / write-off value'
                        value={fmtMoney(summary.expired_value)}
                        sub={`${fmtInt(summary.expired_units)} units expired`}
                        tone={summary.expired_value > summary.gross_profit ? 'bad' : undefined}
                    />
                    <StatCard
                        label='Closing operating cash'
                        value={fmtMoney(summary.closing_cash)}
                        sub={`Opening ${fmtMoney(run.opening_operating_cash)}`}
                    />
                    <StatCard
                        label='Closing inventory value'
                        value={fmtMoney(summary.closing_inv_val)}
                        sub={dayZero ? `Opening ${fmtMoney(dayZero.closing_inv_val)}` : undefined}
                    />
                </div>

                <StatCard
                    label='Gross profit after write-offs (gross profit minus expiry value)'
                    value={fmtMoney(afterWriteOff)}
                    tone={afterWriteOff < 0 ? 'bad' : 'good'}
                />
            </section>

            <section className='rp-section'>
                <h3>Shoppers and baskets</h3>

                <div className='rp-grid-cards'>
                    <StatCard label='Avg customers / day' value={fmtDec(summary.average_customers)} />
                    <StatCard label='Avg basket size' value={`${fmtDec(summary.average_basket_size)} units`} />
                    <StatCard label='Avg transaction value' value={fmtMoney(summary.average_transaction_val)} />
                    <StatCard label='Total visits' value={fmtInt(activity.overview.totalVisits)} />
                </div>

                <h4>Daily Sales Revenue</h4>

                <LineChart
                    title="Daily Sales Revenue"
                    data={dailyRevenueData}
                    yAxisLabel="Revenue (A$)"
                    xAxisLabel="Trading Day"
                    valueFormatter={fmtMoney}
                />

                <h4>Weekday and weekend comparison</h4>
                <DataTable
                    columns={compareColumns}
                    rows={COMPARE_ROWS}
                    rowKey={row => row.label}
                />

                <h4>Customer activity</h4>
                <div className='rp-grid-cards'>
                    <StatCard label='Unique customers' value={fmtInt(activity.overview.uniqueCustomers)} />
                    <StatCard label='Active customers' value={fmtInt(activity.overview.activeCustomers)} />
                    <StatCard label='Repeat customers' value={fmtInt(activity.overview.repeatCustomers)} />
                    <StatCard label='One-time customers' value={fmtInt(activity.overview.oneTimeCustomers)} />
                    <StatCard label='Avg visits / customer' value={fmtDec(activity.overview.averageVisitsPerCustomer, 1)} />
                </div>

                <div className='rp-two-col'>
                    <div>
                        <BarChart
                            title="Customer Visits by Type"
                            data={visitsByType}
                            indexAxis="y"
                            yAxisLabel="Customer Type"
                            xAxisLabel="Visits"
                            valueFormatter={fmtInt}
                        />
                    </div>
                    <div>
                        <BarChart
                            title="Customer Visits by Shopping Mission"
                            data={visitsByMission}
                            indexAxis="y"
                            yAxisLabel="Customer Mission"
                            xAxisLabel="Visits"
                            valueFormatter={fmtInt}
                        />
                    </div>
                </div>

                <div>
                    <LineChart
                        title="Daily Customer Visits"
                        data={dailyCustomerVisits}
                        yAxisLabel="Customer Visits"
                        xAxisLabel="Trading Day"
                        valueFormatter={fmtInt}
                    />
                </div>

                <h4>All customers</h4>

                <AutoTable
                    rows={activity.customers}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='customers'
                />
            </section>

            <section className='rp-section'>
                <h3>Products and categories</h3>

                <div className='rp-two-col'>
                    <div>
                        <BarChart
                            title="Revenue by Category"
                            data={revenueByCategory}
                            yAxisLabel="Revenue (A$)"
                            xAxisLabel="Category"
                            valueFormatter={fmtMoney}
                        />
                    </div>
                    <div>
                        <BarChart
                            title="Gross Profit by Category"
                            data={grossByCategory}
                            yAxisLabel="Gross Profit (A$)"
                            xAxisLabel="Category"
                            valueFormatter={fmtMoney}
                        />
                    </div>
                </div>

                <h4>Category performance</h4>
                <DataTable
                    columns={categoryColumns}
                    rows={categories}
                    rowKey={row => row.categoryName}
                />

                {unsoldCategories.length > 0 && (
                    <p className='rp-note'>
                        {unsoldCategories.length} of {categories.length} categories recorded
                        no sales: {unsoldCategories.map(c => c.categoryName).join(', ')}.
                    </p>
                )}

                <div className='rp-two-col'>
                    <div>
                        <BarChart
                            title="Top-selling products"
                            data={topSellingProducts}
                            indexAxis="y"
                            yAxisLabel="Units Sold"
                            xAxisLabel="Product"
                            valueFormatter={fmtInt}
                        />
                    </div>
                    <div>
                        <BarChart
                            title="Weak-selling products"
                            data={weakSellingProducts}
                            indexAxis="y"
                            yAxisLabel="Units Sold"
                            xAxisLabel="Product"
                            valueFormatter={fmtInt}
                        />
                        <p className='rp-note'>
                            {unsoldProducts.length} of {products.length} products sold no units.
                        </p>
                    </div>
                </div>

                <h4>All products</h4>

                <div className='rp-controls'>
                    <label>
                        Sort by{' '}
                        <select value={sortKey} onChange={e => setSortKey(e.target.value)}>
                            <option value='unitsSold'>Units sold</option>
                            <option value='revenue'>Revenue</option>
                            <option value='grossProfit'>Gross profit</option>
                        </select>
                    </label>
                </div>

                <DataTable
                    columns={productColumns}
                    rows={productRows}
                    rowKey={row => row.productId}
                    previewRows={PREVIEW_ROWS}
                    expandable
                    expandLabel='products'
                />
            </section>
        </div>
    );
};

export default BusinessPerformance;