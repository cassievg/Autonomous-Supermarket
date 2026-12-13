
import React from 'react';
import { Link } from 'react-router-dom';

const RunCard = (props) => {
    const { run } = props;

    const statusLabels = {
        INITIALIZING: 'Initializing',
        READY: 'Ready',
        RUNNING: 'Running',
        COMPLETED: 'Completed',
        FAILED: 'Failed'
    };

    const status = run.status?.toUpperCase() || 'UNKNOWN';

    return (
        <Link to={`/runs/${run.id}`} className='run-card-link'>
            <div className='run-card'>
                <div className='run-card-title'>
                    Run #{run.id}
                </div>

                <div className={`run-card-status status-${status.toLowerCase()}`}>
                    {statusLabels[status] || 'Unknown'}
                </div>
            </div>
        </Link>
    );
};

export default RunCard;
