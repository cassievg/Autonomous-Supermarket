import React from 'react';

const StatCard = ({ label, value, sub, tone }) => (
    <div className={`rp-card${tone ? ` rp-${tone}` : ''}`}>
        <span className='rp-card-label'>{label}</span>
        <span className='rp-card-value'>{value}</span>
        {sub && <span className='rp-card-sub'>{sub}</span>}
    </div>
);

export default StatCard;