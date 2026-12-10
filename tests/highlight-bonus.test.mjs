// 筆記加分：超過 60% 打折（V4.8.3）。直接取 src/app.js 裡的計分引擎來跑。
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { highlightCoverageFactor } from '../src/reading-rank.mjs';

const app = fs.readFileSync(new URL('../src/app.js', import.meta.url), 'utf8').replace(/\r/g, '');
const start = app.indexOf('const HighlightScoringEngine');
const end = app.indexOf('\n})();', start) + '\n})();'.length;
const engine = new Function('highlightCoverageFactor', `${app.slice(start, end)}\nreturn HighlightScoringEngine;`)(highlightCoverageFactor);

// count 個分開的重點，合計佔全文（1000 字）coverage%，5 種顏色、跨 2 分鐘
function marks(coverage, count) {
    const length = Math.floor(coverage * 10 / count);
    const gap = Math.floor((1000 - length * count) / count);
    return Array.from({ length: count }, (_, i) => ({
        color: ['yellow', 'green', 'pink', 'blue', 'orange'][i % 5],
        startOffset: i * (length + gap), length, text: '二氧化碳', timestamp: 1000 + i * (120000 / count)
    }));
}
const score = (highlights) => engine.calculateScore({ highlights, totalTextLength: 1000, questions: [], studentAnswers: [] });

test('覆蓋率折數', () => {
    assert.equal(highlightCoverageFactor(60, 1, 1), 1);
    assert.equal(highlightCoverageFactor(65, 20, 8), 0.7);
    assert.equal(highlightCoverageFactor(74, 53, 13), 0.5);
    assert.equal(highlightCoverageFactor(85, 20, 8), 0.3);
    assert.equal(highlightCoverageFactor(95, 53, 13), 0);
    assert.equal(highlightCoverageFactor(74, 3, 3), 0, '少少幾大塊不算認真');
});

test('認真但畫太多：打折後仍有加分', () => {
    const r = score(marks(74, 20));
    assert.ok(r.stats.segmentCount >= 3, `段落 ${r.stats.segmentCount}`);
    assert.equal(r.breakdown.precision, 0);
    assert.equal(r.totalScore, Math.round((r.breakdown.colorDiversity + r.breakdown.segmentation + r.breakdown.timeDistribution) * 0.5));
    assert.ok(r.totalScore > 0);
});

test('整篇塗滿仍是 0 分，60% 以內不打折', () => {
    assert.equal(score(marks(96, 20)).totalScore, 0);
    assert.equal(score(marks(40, 10)).totalScore, 5 + 1 + 3 + 2);
});
