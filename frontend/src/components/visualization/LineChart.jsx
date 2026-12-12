
import React from 'react';
import { Line } from 'react-chartjs-2';

import {
    Chart as ChartJS,
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
} from 'chart.js';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

const LineChart = (props) => {
    const {
        title,
        data,
        height = 350,
        yAxisLabel,
        xAxisLabel,
        valueFormatter = value => value
    } = props;

    const options = {
        responsive: true,
        maintainAspectRatio: false,

        interaction: {
            mode: 'index',
            intersect: false
        },

        plugins: {
            legend: {
                position: 'top'
            },

            title: {
                display: Boolean(title),
                text: title
            },

            tooltip: {
                callbacks: {
                    label: (context) => {
                        return `${context.dataset.label}: ${
                            valueFormatter(context.parsed.y)
                        }`;
                    }
                }
            }
        },

        scales: {
            x: {
                title: {
                    display: Boolean(xAxisLabel),
                    text: xAxisLabel
                }
            },

            y: {
                beginAtZero: true,
                title: {
                    display: Boolean(yAxisLabel),
                    text: yAxisLabel
                },

                ticks: {
                    callback: value => valueFormatter(value)
                }
            }
        }
    };

    return (
        <div style={{ width: '100%', height: height }}>
            <Line data={data} options={options} />
        </div>
    );
};

export default LineChart;
