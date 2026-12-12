
import React, { useState } from 'react';
import { fmtMoney, fmtDec } from '../../utils/format';

// columns: [{ key, header, align: 'left' | 'right', render?: (row) => node }]
const DataTable = ({
    columns,
    rows,
    rowKey,
    emptyText = 'No data.',
    previewRows,
    expandable = false,
    expandLabel = 'rows'
}) => {
    const [expanded, setExpanded] = useState(false);

    if (!rows || rows.length === 0) {
        return <p className='rp-muted'>{emptyText}</p>;
    }

    const canExpand = expandable &&
        previewRows &&
        rows.length > previewRows;

    const visibleRows = canExpand && !expanded
        ? rows.slice(0, previewRows)
        : rows;

    return (
        <>
            {canExpand && (
                <div className='rp-controls'>
                    <button
                        type='button'
                        onClick={() => setExpanded(prev => !prev)}
                    >
                        {expanded
                            ? 'Show fewer'
                            : `Show all ${rows.length} ${expandLabel}`}
                    </button>
                </div>
            )}

            <div className='rp-table-wrap'>
                <table className='rp-table'>
                    <thead>
                        <tr>
                            {columns.map(col => (
                                <th
                                    key={col.key}
                                    className={col.align === 'right' ? 'rp-right' : ''}
                                >
                                    {col.header}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody>
                        {visibleRows.map((row, i) => (
                            <tr key={rowKey ? rowKey(row, i) : i}>
                                {columns.map(col => (
                                    <td
                                        key={col.key}
                                        className={col.align === 'right' ? 'rp-right' : ''}
                                    >
                                        {col.render ? col.render(row) : row[col.key]}
                                    </td>
                                ))}
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </>
    );
};

const humanize = (key) => key
    .replace(/_/g, ' ')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .replace(/^./, c => c.toUpperCase());

const MONEY_KEY = /revenue|cogs|profit|value|price|sales|spend|cash/i;

// Builds columns from the first row's keys.
export const AutoTable = ({
    rows,
    hide = [],
    emptyText,
    ...tableProps
}) => {
    if (!rows || rows.length === 0) {
        return <p className='rp-muted'>{emptyText || 'No data.'}</p>;
    }

    const keys = Object.keys(rows[0]).filter(key =>
        !hide.includes(key) && typeof rows[0][key] !== 'object'
    );

    const columns = keys.map(key => ({
        key,
        header: humanize(key),
        align: typeof rows[0][key] === 'number' ? 'right' : 'left',
        render: (row) => {
            const v = row[key];

            if (typeof v !== 'number') return String(v ?? '-');

            return MONEY_KEY.test(key)
                ? fmtMoney(v)
                : fmtDec(v, Number.isInteger(v) ? 0 : 2);
        }
    }));

    return (
        <DataTable
            columns={columns}
            rows={rows}
            emptyText={emptyText}
            {...tableProps}
        />
    );
};

export default DataTable;
