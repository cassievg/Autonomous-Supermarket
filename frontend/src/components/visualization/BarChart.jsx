import React from 'react';
import { Bar } from 'react-chartjs-2';

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

const BarChart = (props) => {
    const {
        title,
        data,
        height = 350,
        indexAxis = 'x',
        yAxisLabel,
        xAxisLabel,
        valueFormatter = value => value
    } = props;

    const options = {
        responsive: true,
        maintainAspectRatio: false,

        indexAxis: indexAxis,

        interaction: {
            mode: 'index',
            intersect: true,
            axis: indexAxis === 'y' ? 'y' : 'x'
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
                        const value = indexAxis === 'y'
                            ? context.parsed.x
                            : context.parsed.y;

                        return `${context.dataset.label}: ${valueFormatter(value)}`;
                    }
                }
            }
        },

        scales: {
            x: {
                beginAtZero: true,
                title: {
                    display: Boolean(xAxisLabel),
                    text: xAxisLabel
                },
                ticks: {
                    callback: value => indexAxis === 'y'
                        ? valueFormatter(value)
                        : data.labels[value]
                }
            },

            y: {
                beginAtZero: true,
                title: {
                    display: Boolean(yAxisLabel),
                    text: yAxisLabel
                },
                ticks: {
                    callback: value => indexAxis === 'y'
                        ? data.labels[value]
                        : valueFormatter(value)
                }
            }
        }
    };

    return (
        <div style={{ width: '100%', height: height }}>
            <Bar data={data} options={options} />
        </div>
    );
};

export default BarChart;
