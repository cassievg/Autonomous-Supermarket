import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';

import { getRunById, startRun, getRunReport } from '../services/api/runs';
import CommercialReport from '../components/reports/CommercialReport';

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

    const [selectedReport, setSelectedReport] = useState('summary');
    
    const reportOptions = [
        { value: 'summary', label: 'Summary' },
        ...Array.from({ length: 60 }, (_, i) => ({
            value: String(i + 1),
            label: `Day ${i + 1}`
        }))
    ];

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

        let cancelled = false;

        const fetchReport = async () => {
            try {
                setReportLoading(true);
                setReportError('');

                const data = await getRunReport(id);

                if (!cancelled) {
                    setReport(data);
                };
            } catch (err) {
                if (!cancelled) {
                    setReportError(
                        err.response?.data?.error ||
                        'Failed to load the commercial report.'
                    );
                };
            } finally {
                if (!cancelled) {
                    setReportLoading(false);
                };
            };
        };

        fetchReport();

        return () => { cancelled = true; };
    }, [run?.status, id]);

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
            <button onClick={() => navigate('/dashboard')}>
                Back to Runs
            </button>

            <h2>Run #{id}</h2>

            {error && <p>{error}</p>}

            {run.status === 'READY' && (
                <div>
                    <p>This run is ready to begin.</p>

                    <button
                        onClick={handleStartSimulation}
                        disabled={starting}
                    >
                        {starting ? 'Starting...' : 'Run Simulation'}
                    </button>
                </div>
            )}

            {run.status === 'RUNNING' && (
                <p>Running simulation...</p>
            )}

            {run.status === 'COMPLETED' && (
                <div className='run-report'>
                    <div className='run-report-header'>
                        <h3>60-Day Commercial Report</h3>

                        <div className='run-report-selector'>
                            <label htmlFor='report-select'>Viewing:</label>

                            <select
                                id='report-select'
                                value={selectedReport}
                                onChange={(e) => setSelectedReport(e.target.value)}
                            >
                                {reportOptions.map(option => (
                                    <option
                                        key={option.value}
                                        value={option.value}
                                    >
                                        {option.label}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>

                    {reportLoading && <p>Loading report...</p>}
                    {reportError && <p>{reportError}</p>}

                    {report && !reportLoading && (
                        selectedReport === 'summary' ? (
                            <CommercialReport
                                run={run}
                                report={report}
                            />
                        ) : (
                            <div className='daily-report-placeholder'>
                                <h4>Day {selectedReport}</h4>
                                <p>
                                    The daily report view will go here.
                                    We'll connect it to the daily report endpoint next.
                                </p>
                            </div>
                        )
                    )}
                </div>
            )}

            {run.status === 'FAILED' && (
                <div>
                    <p>Simulation failed.</p>
                </div>
            )}
        </div>
    );
};

export default RunDetails;