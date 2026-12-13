
import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import RunCard from '../components/RunCard';

import './Dashboard.css';
import { getRuns } from '../services/api/runs';

const Dashboard = () => {
    const [runs, setRuns] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const navigate = useNavigate();

    useEffect(() => {
        const loadRuns = async () => {
            try {
                const runsData = await getRuns();
                setRuns(runsData);
            } catch (err) {
                setError(err.response?.data?.error || 'Failed to load runs.');
            } finally {
                setLoading(false);
            }
        };

        loadRuns();
    }, []);

    return (
        <div className='dashboard-container'>
            <div className='dashboard-header'>
                <div className='dashboard-heading'>
                    <h1 className='dashboard-title'>
                        Autonomous Supermarket Simulator
                    </h1>

                    <p className='dashboard-location'>
                        Swanston Street / Melbourne Town Hall vicinity, Melbourne CBD
                    </p>
                </div>

                <button
                    className='create-run-button'
                    onClick={() => navigate('/runs/create')}
                    title='Create new run'
                >
                    +
                </button>
            </div>

            <div className='dashboard-section-heading'>
                <h2>Simulation Runs</h2>
                <span>{runs.length} runs</span>
            </div>

            <div className='dashboard-runs'>
                {loading ? (
                    <p className='dashboard-message'>Loading runs...</p>
                ) : error ? (
                    <p className='dashboard-message dashboard-error'>{error}</p>
                ) : runs.length === 0 ? (
                    <p className='dashboard-message'>
                        No simulation runs have been created yet.
                    </p>
                ) : (
                    runs.map(run => (
                        <RunCard
                            key={run.id}
                            run={run}
                        />
                    ))
                )}
            </div>
        </div>
    );
};

export default Dashboard;
