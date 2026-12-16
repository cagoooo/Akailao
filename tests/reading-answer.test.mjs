import test from 'node:test';
import assert from 'node:assert/strict';
import {
    readingAnswerKey,
    isReadingAnswerCorrect,
    isSameReadingAnswer,
    setReadingAnswer,
    formatReadingAnswer,
} from '../src/reading-answer.mjs';
import { computeReadingRankings } from '../src/reading-rank.mjs';

test('多個正解：選到任一個都算對，其他不算', () => {
    const q = { correctAnswer: 2 };
    setReadingAnswer(q, [4, 2]);
    assert.deepEqual(q, { correctAnswer: 2, acceptedAnswers: [2, 4] });
    const key = readingAnswerKey(q);
    assert.equal(isReadingAnswerCorrect(key, 2), true);
    assert.equal(isReadingAnswerCorrect(key, 4), true);
    assert.equal(isReadingAnswerCorrect(key, 1), false);
    assert.equal(isReadingAnswerCorrect(key, 0), false); // 沒作答不給分
});

test('改回單一正解或送分時，清掉多選清單', () => {
    const q = { correctAnswer: 2, acceptedAnswers: [2, 4] };
    setReadingAnswer(q, [3]);
    assert.deepEqual(q, { correctAnswer: 3 });
    setReadingAnswer(q, [1, 3]);
    setReadingAnswer(q, 0);
    assert.deepEqual(q, { correctAnswer: 0 });
    assert.equal(isReadingAnswerCorrect(readingAnswerKey(q), 0), true);
});

test('舊資料與過期清單：以 correctAnswer 為準', () => {
    assert.equal(readingAnswerKey({ correctAnswer: 3 }), 3);
    assert.equal(readingAnswerKey({ correctAnswer: 1, acceptedAnswers: [2, 4] }), 1);
    assert.equal(isReadingAnswerCorrect(3, '3'), true);
    assert.equal(isReadingAnswerCorrect(undefined, 1), false);
});

test('比較與顯示', () => {
    assert.equal(isSameReadingAnswer([2, 4], [4, 2]), true);
    assert.equal(isSameReadingAnswer(2, [2]), true);
    assert.equal(isSameReadingAnswer(2, [2, 4]), false);
    assert.equal(isSameReadingAnswer(0, [2]), false);
    assert.equal(formatReadingAnswer([2, 4]), '2、4');
    assert.equal(formatReadingAnswer([2, 4], '選項'), '選項2、選項4');
    assert.equal(formatReadingAnswer(0), '送分');
});

test('排行榜：多個正解的題目，選任一個都得分', () => {
    const questions = [{}, {}];
    const student = (name, answer) => ({ name, answer: JSON.stringify(answer) });
    const ranked = computeReadingRankings(
        [student('甲', [2, 1]), student('乙', [4, 1]), student('丙', [3, 1])],
        questions,
        [[2, 4], 1],
    );
    const score = Object.fromEntries(ranked.map(r => [r.name, r.baseScore]));
    assert.deepEqual(score, { 甲: 100, 乙: 100, 丙: 50 });
});
