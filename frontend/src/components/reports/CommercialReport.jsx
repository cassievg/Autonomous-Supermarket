import React, { useState } from 'react';

import BusinessPerformance from './BusinessPerformance';
import InventoryPerformance from './InventoryPerformance';
import BusinessDiagnosis from './BusinessDiagnosis';
import CommercialAssurance from './CommercialAssurance';
import DailyOperations from './DailyOperations';
import ModelDeclaration from './ModelDeclaration';

import './report.css';
import './CommercialReport.css';

const CHAPTERS = [
    {
        id: 'business',
        title: 'Business Performance',
        component: BusinessPerformance
    },
    {
        id: 'inventory',
        title: 'Inventory Performance',
        component: InventoryPerformance
    },
    {
        id: 'diagnosis',
        title: 'Business Diagnosis',
        component: BusinessDiagnosis
    },
    {
        id: 'assurance',
        title: 'Commercial Assurance',
        component: CommercialAssurance
    },
    {
        id: 'daily',
        title: 'Daily Operations',
        component: DailyOperations
    },
    {
        id: 'model',
        title: 'Model Declaration',
        component: ModelDeclaration
    }
];

const CommercialReport = ({ run, report }) => {
    const [currentChapter, setCurrentChapter] = useState(0);

    const chapter = CHAPTERS[currentChapter];
    const ChapterComponent = chapter.component;

    const handlePrevious = () => {
        setCurrentChapter(current => Math.max(0, current - 1));
    };

    const handleNext = () => {
        setCurrentChapter(current =>
            Math.min(CHAPTERS.length - 1, current + 1)
        );
    };

    return (
        <div className='commercial-report'>
            <aside className='report-contents'>
                <h4>Contents</h4>

                <ol>
                    {CHAPTERS.map((item, index) => (
                        <li key={item.id}>
                            <button
                                className={
                                    currentChapter === index
                                        ? 'active'
                                        : ''
                                }
                                onClick={() => setCurrentChapter(index)}
                            >
                                <span>Chapter {index + 1}</span>
                                {item.title}
                            </button>
                        </li>
                    ))}
                </ol>
            </aside>

            <main className='report-chapter'>
                <div className='chapter-heading'>
                    <p>Chapter {currentChapter + 1}</p>
                    <h2>{chapter.title}</h2>
                </div>

                <ChapterComponent
                    run={run}
                    report={chapter.id === 'daily'
                        ? null
                        : report[chapter.id]
                    }
                />

                <div className='chapter-navigation'>
                    <button
                        onClick={handlePrevious}
                        disabled={currentChapter === 0}
                    >
                        Previous Chapter
                    </button>

                    <span>
                        {currentChapter + 1} of {CHAPTERS.length}
                    </span>

                    <button
                        onClick={handleNext}
                        disabled={currentChapter === CHAPTERS.length - 1}
                    >
                        Next Chapter
                    </button>
                </div>
            </main>
        </div>
    );
};

export default CommercialReport;