// Role/Owner: Member 3 (Analytics, Graph & Visualization Lead)
// Core Responsibility: 2x2 confusion matrix heatmap; colour strength shows the share of each actual class
// Key Interface/Contract: Accepts `{ matrix }` with true_positive / false_positive / true_negative / false_negative counts

import React from 'react';
import ChartCard from './ChartCard.jsx';

export default function ConfusionMatrix({ matrix }) {
  const hasData = Boolean(matrix) && ['true_positive', 'false_positive', 'true_negative', 'false_negative'].every((k) => typeof matrix[k] === 'number');

  if (!hasData) {
    return <ChartCard title="Confusion Matrix (Test Split)" empty />;
  }

  const { true_positive: tp, false_positive: fp, true_negative: tn, false_negative: fn } = matrix;
  const rowTotal = { Factual: tn + fp, Misinformation: fn + tp };
  const total = tn + fp + fn + tp;

  // Rows are the ACTUAL class, columns are the PREDICTED class.
  const cells = [
    { code: 'TN', value: tn, actual: 'Factual', predicted: 'Factual', correct: true },
    { code: 'FP', value: fp, actual: 'Factual', predicted: 'Misinformation', correct: false },
    { code: 'FN', value: fn, actual: 'Misinformation', predicted: 'Factual', correct: false },
    { code: 'TP', value: tp, actual: 'Misinformation', predicted: 'Misinformation', correct: true },
  ];

  const colour = (cell) => {
    const share = cell.value / rowTotal[cell.actual];            // 0..1 within the actual class
    const alpha = (0.15 + 0.75 * share).toFixed(2);              // stronger colour = larger share
    return cell.correct ? `rgba(16, 185, 129, ${alpha})` : `rgba(239, 68, 68, ${alpha})`;
  };

  return (
    <ChartCard
      title="Confusion Matrix (Test Split)"
      subtitle={`${total} test threads. Each cell shows the count and its share of the actual class.`}
    >
      <div className="grid grid-cols-[auto_1fr_1fr] gap-2 text-center text-xs">
        <div />
        <div className="font-semibold text-slate-500">Predicted: Factual</div>
        <div className="font-semibold text-slate-500">Predicted: Misinfo</div>

        {['Factual', 'Misinformation'].map((actual) => (
          <React.Fragment key={actual}>
            <div className="flex items-center font-semibold text-slate-500 [writing-mode:vertical-rl] rotate-180">
              Actual: {actual === 'Misinformation' ? 'Misinfo' : actual}
            </div>
            {cells
              .filter((c) => c.actual === actual)
              .map((c) => (
                <div
                  key={c.code}
                  title={`${c.code}: ${c.value} threads that are really ${c.actual.toLowerCase()} and were predicted ${c.predicted.toLowerCase()}`}
                  className="rounded-lg p-4 text-slate-900 dark:text-white"
                  style={{ backgroundColor: colour(c) }}
                >
                  <div className="text-[11px] font-semibold opacity-80">{c.code}</div>
                  <div className="text-2xl font-bold">{c.value}</div>
                  <div className="opacity-80">{((c.value / rowTotal[c.actual]) * 100).toFixed(1)}% of {actual === 'Misinformation' ? 'misinfo' : 'factual'}</div>
                </div>
              ))}
          </React.Fragment>
        ))}
      </div>
    </ChartCard>
  );
}
