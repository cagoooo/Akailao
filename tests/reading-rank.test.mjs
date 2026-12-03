import test from 'node:test';
import assert from 'node:assert/strict';
import {
    computeReadingRankings,
    findMyReadingRank,
    buildMyBonusModalPayload,
} from '../src/reading-rank.mjs';

const SAMPLE_QUESTIONS = [
    { question: 'Q1', options: ['A', 'B'] },
    { question: 'Q2', options: ['A', 'B'] },
    { question: 'Q3', options: ['A', 'B'] },
    { question: 'Q4', options: ['A', 'B'] },
];
const SAMPLE_KEY = [1, 2, 1, 2];

function makeStudent(idx, {
    baseScore = 100,
    highlightBonus = 0,
    durationMs = 300000 + idx * 1000,
    interactionMode = 'reading_comprehension',
    highlightAnalysis = undefined,
    scoreUpdateToken = undefined,
    answer = JSON.stringify([1, 2, 1, 2]),
} = {}) {
    const analysis = highlightAnalysis !== undefined
        ? highlightAnalysis
        : (highlightBonus > 0
            ? {
                score: highlightBonus,
                breakdown: { colorDiversity: 2, precision: 5, segmentation: 3, relevance: 2, timeDistribution: 0 },
                stats: { highlightCount: 4, colorCount: 2, coverageRate: 12, segmentCount: 3 },
            }
            : null);
    return {
        name: `學生${String(idx).padStart(2, '0')}`,
        interactionMode,
        answer,
        baseScore,
        totalScore: baseScore + highlightBonus,
        highlightAnalysis: analysis,
        durationMs,
        timestamp: 1700000000000 + idx * 1000,
        ...(scoreUpdateToken ? { scoreUpdateToken } : {}),
    };
}

test('computeReadingRankings 排序 15 位學生並正確標示第 11 名以後名次', () => {
    const students = [];
    for (let i = 1; i <= 15; i++) {
        // 越前面的學生分數越高，確保學生12掉到第12名
        students.push(makeStudent(i, {
            baseScore: i <= 10 ? 100 : 75,
            highlightBonus: i <= 10 ? (15 - i) : (15 - i),
            answer: JSON.stringify(i <= 10 ? [1, 2, 1, 2] : [1, 2, 1, 1]),
            durationMs: 300000 + i * 1000,
        }));
    }

    const ranked = computeReadingRankings(students, SAMPLE_QUESTIONS, SAMPLE_KEY);
    assert.equal(ranked.length, 15);
    assert.equal(ranked[0].name, '學生01');
    assert.equal(ranked[0].rank, 1);
    assert.equal(ranked[11].name, '學生12');
    assert.equal(ranked[11].rank, 12);

    const myRank = findMyReadingRank(ranked, '學生12');
    assert.ok(myRank);
    assert.equal(myRank.rank, 12);
    assert.equal(myRank.totalCount, 15);
    assert.equal(myRank.inTop10, false);
    assert.equal(myRank.isOutsideTop10, true);
    assert.equal(myRank.entry.baseScore, 75);
    assert.equal(myRank.entry.highlightBonus, 3);
    assert.equal(myRank.entry.totalScore, 78);
});

test('findMyReadingRank 在前 10 名與未交卷時回傳正確狀態', () => {
    const students = [
        makeStudent(1, { highlightBonus: 10 }),
        makeStudent(2, { highlightBonus: 5 }),
    ];
    const ranked = computeReadingRankings(students, SAMPLE_QUESTIONS, SAMPLE_KEY);

    const top = findMyReadingRank(ranked, '學生02');
    assert.equal(top.rank, 2);
    assert.equal(top.inTop10, true);
    assert.equal(top.isOutsideTop10, false);

    assert.equal(findMyReadingRank(ranked, '還沒交卷的同學'), null);
    assert.equal(findMyReadingRank(ranked, ''), null);
});

test('computeReadingRankings 忽略非閱讀測驗與壞掉的答案，且優先採納教師重算分數', () => {
    const students = [
        makeStudent(1, { interactionMode: 'multiple_choice', answer: '"A"' }),
        makeStudent(2, { answer: 'not-json' }),
        makeStudent(3, {
            baseScore: 100,
            highlightBonus: 5,
            answer: JSON.stringify([1, 1, 1, 1]), // 若本地重算只有 50，但有教師 scoreUpdateToken 應採 100
            scoreUpdateToken: 'tok-1',
        }),
        makeStudent(4, {
            baseScore: 75,
            highlightBonus: 0,
            answer: JSON.stringify([1, 2, 1, 1]),
        }),
    ];

    // 即使 answerKey 為 null（SEC-1），有 baseScore 的學生也能正確排名
    const rankedNoKey = computeReadingRankings(students, SAMPLE_QUESTIONS, null);
    assert.equal(rankedNoKey.length, 2);
    assert.equal(rankedNoKey[0].name, '學生03');
    assert.equal(rankedNoKey[0].baseScore, 100);
    assert.equal(rankedNoKey[0].totalScore, 105);
    assert.equal(rankedNoKey[1].name, '學生04');
    assert.equal(rankedNoKey[1].baseScore, 75);
});

test('buildMyBonusModalPayload 處理有加分、畫超過60%零分、沒畫重點三種狀況', () => {
    // 1. 沒畫重點（highlightAnalysis === null）
    const ranked1 = computeReadingRankings([
        makeStudent(1, { baseScore: 75, highlightBonus: 0, highlightAnalysis: null, answer: JSON.stringify([1, 2, 1, 1]) }),
    ], SAMPLE_QUESTIONS, SAMPLE_KEY);
    const p1 = buildMyBonusModalPayload(findMyReadingRank(ranked1, '學生01'));
    assert.equal(p1.analysis.score, 0);
    assert.equal(p1.analysis.stats.highlightCount, 0);
    assert.match(p1.opts.badge, /第 1 名/);
    assert.equal(p1.opts.scoreSummary.baseScore, 75);
    assert.equal(p1.opts.scoreSummary.totalScore, 75);
    assert.match(p1.opts.tip, /螢光筆/);

    // 2. 畫超過 60% 導致 +0 分
    const overAnalysis = {
        score: 0,
        breakdown: { colorDiversity: 0, precision: 0, segmentation: 0, relevance: 0, timeDistribution: 0 },
        stats: { highlightCount: 8, colorCount: 3, coverageRate: 72, segmentCount: 4 },
    };
    const ranked2 = computeReadingRankings([
        makeStudent(2, { baseScore: 75, highlightBonus: 0, highlightAnalysis: overAnalysis, answer: JSON.stringify([1, 2, 1, 1]) }),
    ], SAMPLE_QUESTIONS, SAMPLE_KEY);
    const p2 = buildMyBonusModalPayload(findMyReadingRank(ranked2, '學生02'));
    assert.equal(p2.analysis.stats.coverageRate, 72);
    assert.match(p2.opts.tip, /60%/);

    // 3. 有加分
    const ranked3 = computeReadingRankings([
        makeStudent(3, { baseScore: 100, highlightBonus: 12 }),
    ], SAMPLE_QUESTIONS, SAMPLE_KEY);
    const p3 = buildMyBonusModalPayload(findMyReadingRank(ranked3, '學生03'));
    assert.equal(p3.analysis.score, 12);
    assert.equal(p3.opts.scoreSummary.totalScore, 112);
    assert.match(p3.opts.tip, /筆記品質越好/);
});
