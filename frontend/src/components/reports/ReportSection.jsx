
import React from 'react';

const ReportSection = (props) => {
    const {
        title,
        children,
        className = ''
    } = props;

    return (
        <section className={`rp-section ${className}`}>
            <h3>{title}</h3>
            {children}
        </section>
    );
};

export default ReportSection;
