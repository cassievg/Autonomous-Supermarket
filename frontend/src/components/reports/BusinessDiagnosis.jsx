
import React, { useEffect, useState } from 'react';

import {
    getReportsByRun,
    createReport,
    updReport
} from '../../services/api/reports';

import './report.css';

const EMPTY_FINDING = {
    title: '',
    observation: '',
    diagnosis: '',
    business_implication: '',
    recommendation: '',
    model_limitations: ''
};

const createEmptyFindings = () => [
    { ...EMPTY_FINDING, finding_number: 1 },
    { ...EMPTY_FINDING, finding_number: 2 },
    { ...EMPTY_FINDING, finding_number: 3 }
];

const BusinessDiagnosis = ({ run, report }) => {
    const [findings, setFindings] = useState(createEmptyFindings);
    const [isEditing, setIsEditing] = useState(false);
    const [isLoading, setIsLoading] = useState(true);
    const [isSaving, setIsSaving] = useState(false);
    const [error, setError] = useState('');
    const [message, setMessage] = useState('');

    const runId = run?.id;

    useEffect(() => {
        const fetchReports = async () => {
            if (!runId) {
                setError('Run ID is unavailable.');
                setIsLoading(false);
                return;
            };

            try {
                const data = await getReportsByRun(runId);

                const loadedFindings = createEmptyFindings();

                data.forEach(item => {
                    const index = item.finding_number - 1;

                    if (index >= 0 && index < 3) {
                        loadedFindings[index] = {
                            ...item,
                            model_limitations: item.model_limitations || ''
                        };
                    };
                });

                setFindings(loadedFindings);

                // New reports open directly in edit mode.
                setIsEditing(data.length === 0);
            } catch (err) {
                setError(
                    err.response?.data?.error ||
                    'Failed to retrieve business diagnosis.'
                );
            } finally {
                setIsLoading(false);
            };
        };

        fetchReports();
    }, [runId]);

    const handleChange = (findingNumber, field, value) => {
        setFindings(current =>
            current.map(finding =>
                finding.finding_number === findingNumber
                    ? { ...finding, [field]: value }
                    : finding
            )
        );
    };

    const handleSave = async () => {
        setError('');
        setMessage('');

        for (const finding of findings) {
            const requiredFields = [
                'title',
                'observation',
                'diagnosis',
                'business_implication',
                'recommendation'
            ];

            const missingField = requiredFields.find(
                field => !finding[field]?.trim()
            );

            if (missingField) {
                setError(
                    `Please complete ${missingField.replaceAll('_', ' ')} in Finding ${finding.finding_number}.`
                );
                return;
            };
        };

        if (
            findings[0].model_limitations.trim() === ''
        ) {
            setError('Please provide the model limitations.');
            return;
        };

        setIsSaving(true);

        try {
            const savedFindings = [];

            for (const finding of findings) {
                const details = {
                    finding_number: finding.finding_number,
                    title: finding.title,
                    observation: finding.observation,
                    diagnosis: finding.diagnosis,
                    business_implication: finding.business_implication,
                    recommendation: finding.recommendation,
                    ...(finding.finding_number === 1 && {
                        model_limitations: finding.model_limitations
                    })
                };

                let result;

                if (finding.id) {
                    await updReport(finding.id, details);
                    result = finding;
                } else {
                    result = await createReport(runId, details);
                    result = {
                        ...finding,
                        id: result.id
                    };
                };

                savedFindings.push(result);
            };

            setFindings(savedFindings);
            setIsEditing(false);
            setMessage('Business diagnosis saved successfully.');
        } catch (err) {
            setError(
                err.response?.data?.error ||
                'Failed to save business diagnosis.'
            );
        } finally {
            setIsSaving(false);
        };
    };

    if (isLoading) {
        return <p>Loading business diagnosis...</p>;
    };

    if (error && !isEditing && findings.every(f => !f.id)) {
        return <p className='report-error'>{error}</p>;
    };

    return (
        <div className='business-diagnosis'>

            <div className='diagnosis-heading'>
                <div>
                    <h3>Commercial Diagnosis and Management Recommendations</h3>
                    <p>
                        Three material findings from the 60-day simulation,
                        supported by operational and commercial evidence.
                    </p>
                </div>

                {!isEditing && (
                    <button onClick={() => {
                        setError('');
                        setMessage('');
                        setIsEditing(true);
                    }}>
                        Edit Report
                    </button>
                )}
            </div>

            {error && (
                <p className='report-error'>{error}</p>
            )}

            {message && (
                <p className='report-success'>{message}</p>
            )}

            {findings.map(finding => (
                <section
                    className='diagnosis-finding'
                    key={finding.finding_number}
                >
                    <h3>Finding {finding.finding_number}</h3>

                    {isEditing ? (
                        <>
                            <div className='diagnosis-field'>
                                <label>Finding title</label>
                                <input
                                    type='text'
                                    value={finding.title}
                                    onChange={e => handleChange(
                                        finding.finding_number,
                                        'title',
                                        e.target.value
                                    )}
                                    placeholder='Enter finding title'
                                />
                            </div>

                            <div className='diagnosis-field'>
                                <label>Observation and evidence</label>
                                <textarea
                                    value={finding.observation}
                                    onChange={e => handleChange(
                                        finding.finding_number,
                                        'observation',
                                        e.target.value
                                    )}
                                    placeholder='Describe the observation and supporting evidence'
                                />
                            </div>

                            <div className='diagnosis-field'>
                                <label>Diagnosis</label>
                                <textarea
                                    value={finding.diagnosis}
                                    onChange={e => handleChange(
                                        finding.finding_number,
                                        'diagnosis',
                                        e.target.value
                                    )}
                                    placeholder='Explain what the evidence indicates'
                                />
                            </div>

                            <div className='diagnosis-field'>
                                <label>Business implication</label>
                                <textarea
                                    value={finding.business_implication}
                                    onChange={e => handleChange(
                                        finding.finding_number,
                                        'business_implication',
                                        e.target.value
                                    )}
                                    placeholder='Explain why this matters to the business'
                                />
                            </div>

                            <div className='diagnosis-field'>
                                <label>Management recommendation</label>
                                <textarea
                                    value={finding.recommendation}
                                    onChange={e => handleChange(
                                        finding.finding_number,
                                        'recommendation',
                                        e.target.value
                                    )}
                                    placeholder='Recommend a practical management action'
                                />
                            </div>

                            {finding.finding_number === 1 && (
                                <div className='diagnosis-field'>
                                    <label>Material model limitations</label>
                                    <textarea
                                        value={finding.model_limitations}
                                        onChange={e => handleChange(
                                            finding.finding_number,
                                            'model_limitations',
                                            e.target.value
                                        )}
                                        placeholder='Describe important assumptions and limitations'
                                    />
                                </div>
                            )}
                        </>
                    ) : (
                        <>
                            <h4>{finding.title}</h4>

                            <div className='diagnosis-content'>
                                <h5>Observation and Evidence</h5>
                                <p>{finding.observation}</p>

                                <h5>Diagnosis</h5>
                                <p>{finding.diagnosis}</p>

                                <h5>Business Implication</h5>
                                <p>{finding.business_implication}</p>

                                <h5>Management Recommendation</h5>
                                <p>{finding.recommendation}</p>
                            </div>
                        </>
                    )}
                </section>
            ))}

            {!isEditing && findings[0].model_limitations && (
                <section className='diagnosis-limitations'>
                    <h3>Material Model Limitations</h3>
                    <p>{findings[0].model_limitations}</p>
                </section>
            )}

            {isEditing && (
                <div className='diagnosis-actions'>
                    <button
                        onClick={handleSave}
                        disabled={isSaving}
                    >
                        {isSaving ? 'Saving...' : 'Save Report'}
                    </button>

                    {findings.some(f => f.id) && (
                        <button
                            onClick={async () => {
                                setError('');
                                setMessage('');

                                try {
                                    const data = await getReportsByRun(runId);
                                    const loaded = createEmptyFindings();

                                    data.forEach(item => {
                                        loaded[item.finding_number - 1] = {
                                            ...item,
                                            model_limitations: item.model_limitations || ''
                                        };
                                    });

                                    setFindings(loaded);
                                    setIsEditing(false);
                                } catch (err) {
                                    setError('Failed to reload saved report.');
                                };
                            }}
                            disabled={isSaving}
                        >
                            Cancel
                        </button>
                    )}
                </div>
            )}
        </div>
    );
};

export default BusinessDiagnosis;
