import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import RunCard from '../components/RunCard';

import './Dashboard.css';
import { getRuns } from '../services/api/runs';

const Dashboard = () => {
    const [runs, setRuns] = useState([]);

    const [loading, setLoading] = useState(false);

    const navigate = useNavigate();

    useEffect(() => {
        const loadSetupData = async () => {
            try {
                const runsData = await getRuns();
                setRuns(runsData);
            } catch (err) {
                setError(err.message || 'Failed to load runs.');
            } finally {
                setLoading(false);
            }
        };

        loadSetupData();
    }, []);

    return (
        <div className='dashboard-container'>
            <div className='dashboard-header'>
                <h1 className='dashboard-title'>
                    Autonomous Supermarket Simulator
                </h1>
                <h2 className='location'>
                    Swanston Street / Melbourne Town Hall vicinity, Melbourne CBD
                </h2>

                <button
                    className='create-run-button'
                    onClick={() => navigate('/runs/create')}
                >
                    +
                </button>
            </div>

            <div className='dashboard-runs'>
                {
                    loading ?
                    'Loading runs' : 
                    runs.map((run) => (
                        <RunCard
                            key={run.id}
                            run={run}
                        />
                    ))
                }
            </div>
        </div>
    );
};

export default Dashboard;