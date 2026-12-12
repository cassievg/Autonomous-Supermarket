import React from 'react';
import { Link } from 'react-router-dom';

const RunCard = (props) => {
    const {
        run
    } = props;

    return (
        <Link to={`/runs/${run.id}`} className='run-card-link'>
            <div className='run-card'>
                <div className='run-card-title'>
                    Run #{run.id}
                </div>

                <div className='run-card-status'>
                    Ready
                </div>
            </div>
        </Link>
    );
};

export default RunCard;