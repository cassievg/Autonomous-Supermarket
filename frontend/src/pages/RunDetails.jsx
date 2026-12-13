import React, { useEffect, useState, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { getRunById, startRun, getRunReport } from '../services/api/runs';
import CommercialReport from '../components/reports/CommercialReport';

import './RunDetails.css';

const RunDetails = () => {
    const { id } = useParams();
    const navigate = useNavigate();

    const [run, setRun] = useState(null);
    const [report, setReport] = useState(null);
    const [loading, setLoading] = useState(true);
    const [starting, setStarting] = useState(false);
    const [reportLoading, setReportLoading] = useState(false);
    const [error, setError] = useState('');
    const [reportError, setReportError] = useState('');

    const fetchReport = useCallback(async () => {
        try {
            setReportLoading(true);
            setReportError('');
            setReport(null);

            const data = await getRunReport(id);
            setReport(data);
        } catch (err) {
            setReportError(
                err.response?.data?.error ||
                'Failed to load the commercial report.'
            );
        } finally {
            setReportLoading(false);
        };
    }, [id]);

    useEffect(() => {
        if (run?.status !== 'RUNNING') {
            return;
        };

        const interval = setInterval(async () => {
            try {
                const data = await getRunById(id);
                setRun(data);
            } catch (err) {
                console.error('Failed to refresh run status:', err);
            };
        }, 2000);

        return () => clearInterval(interval);
    }, [run?.status, id]);

    useEffect(() => {
        const fetchRun = async () => {
            try {
                const data = await getRunById(id);
                setRun(data);
            } catch (err) {
                setError('Failed to load run details.');
            } finally {
                setLoading(false);
            };
        };

        fetchRun();
    }, [id]);

    useEffect(() => {
        if (run?.status !== 'COMPLETED') {
            return;
        };

        fetchReport();
    }, [run?.status, fetchReport]);

    const handleStartSimulation = async () => {
        try {
            setStarting(true);
            setError('');

            await startRun(id);

            const data = await getRunById(id);
            setRun(data);
        } catch (err) {
            setError(
                err.response?.data?.error ||
                'Failed to start simulation.'
            );
        } finally {
            setStarting(false);
        };
    };

    if (loading) {
        return <p>Loading run details...</p>;
    };

    if (!run) {
        return <p>{error || 'Run not found.'}</p>;
    };

    return (
        <div className='run-details-container'>
            <div className='run-details-header'>
                <h2 className='run-details-title'>
                    Run #{id}
                </h2>

                <button
                    className='run-details-back'
                    onClick={() => navigate('/dashboard')}
                >
                    Back to Runs
                </button>
            </div>

            {error && (
                <p className='run-error-message'>
                    {error}
                </p>
            )}

            {run.status === 'READY' && (
                <div className='run-status-panel'>
                    <h3 className='run-status-title'>
                        Simulation Ready
                    </h3>

                    <p className='run-status-description'>
                        This run has been initialized and is ready to begin.
                        Starting the simulation will process all 60 operating days.
                    </p>

                    <div className='run-status-actions'>
                        <button
                            className='run-start-button'
                            onClick={handleStartSimulation}
                            disabled={starting}
                        >
                            {starting ? 'Starting...' : 'Run Simulation'}
                        </button>
                    </div>
                </div>
            )}

            {run.status === 'RUNNING' && (
                <div className='run-status-panel'>
                    <h3 className='run-status-title'>
                        Simulation in Progress
                    </h3>

                    <p className='run-status-description'>
                        The supermarket simulation is processing its 60 operating days.
                        Please wait while the simulation completes.
                    </p>

                    <div className='run-loading-indicator'>
                        <span className='run-loading-spinner' />
                        Processing simulation...
                    </div>
                </div>
            )}

            {run.status === 'COMPLETED' && (
                <>
                    {reportLoading && (
                        <div className='run-status-panel'>
                            <h3 className='run-status-title'>
                                Simulation Completed
                            </h3>

                            <p className='run-status-description'>
                                All 60 operating days have been processed successfully.
                                The commercial report is now being prepared.
                            </p>

                            <div className='run-loading-indicator'>
                                <span className='run-loading-spinner' />
                                Retrieving commercial report...
                            </div>
                        </div>
                    )}

                    {reportError && (
                        <div className='run-status-panel'>
                            <h3 className='run-status-title'>
                                Simulation Completed
                            </h3>

                            <p className='run-error-message'>
                                {reportError}
                            </p>
                        </div>
                    )}

                    {report && !reportLoading && !reportError && (
                        <div className='run-report'>
                            <div className='run-report-header'>
                                <h3>60-Day Commercial Report</h3>
                            </div>

                            <CommercialReport
                                run={run}
                                report={report}
                            />
                        </div>
                    )}
                </>
            )}

            {run.status === 'FAILED' && (
                <div className='run-status-panel'>
                    <h3 className='run-status-title'>
                        Simulation Failed
                    </h3>

                    <p className='run-status-description'>
                        The simulation could not be completed successfully.
                    </p>
                </div>
            )}
        </div>
    );
};

export default RunDetails;