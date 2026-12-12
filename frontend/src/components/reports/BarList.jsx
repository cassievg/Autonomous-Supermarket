import React from 'react';

// items: [{ label, value }]; format: (value) => string
const BarList = ({ items, format, emptyText = 'No data.' }) => {
    if (!items || items.length === 0) {
        return <p className='rp-muted'>{emptyText}</p>;
    };

    const top = Math.max(...items.map(item => item.value), 0);

    return (
        <ul className='rp-barlist'>
            {items.map(item => (
                <li key={item.label}>
                    <div className='rp-barlist-head'>
                        <span>{item.label}</span>
                        <span>{format(item.value)}</span>
                    </div>
                    <div className='rp-track'>
                        <div
                            className='rp-fill'
                            style={{
                                width: item.value > 0 && top > 0
                                    ? `${Math.max(1, (item.value / top) * 100)}%`
                                    : '0%'
                            }}
                        />
                    </div>
                </li>
            ))}
        </ul>
    );
};

export default BarList;