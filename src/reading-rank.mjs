// 🆕 [V4.7.19] 閱讀測驗全班即時排名與學生本人加分查詢（純邏輯模組，供學生端與單元測試共用）
import { isReadingAnswerCorrect } from './reading-answer.mjs';

/**
 * 計算所有已交卷學生的閱讀測驗完整排名。
 * 排序順序：總分降序 → 作答時長升序 → 提交時間升序 → 姓名升序。
 *
 * @param {Array<Object>} studentsData - Firestore studentResponses 陣列
 * @param {Array<Object>} questions - 閱讀測驗題目陣列
 * @param {Array<number|number[]>|null} answerKey - 正解鍵陣列（學生端 SEC-1 找不到時可為 null）
 * @returns {Array<Object>} 附帶 1-based rank 的排序陣列
 */
export function computeReadingRankings(studentsData, questions, answerKey) {
    if (!Array.isArray(studentsData) || !Array.isArray(questions) || questions.length === 0) {
        return [];
    }

    const rankedStudents = [];

    studentsData.forEach((student) => {
        if (!student || !student.answer) return;
        // 若文件有明確標記其他互動模式，跳過以免混入非閱讀測驗答案
        if (student.interactionMode && student.interactionMode !== 'reading_comprehension') {
            return;
        }

        let studentAnswers;
        try {
            studentAnswers = typeof student.answer === 'string'
                ? JSON.parse(student.answer)
                : student.answer;
        } catch (e) {
            return;
        }
        if (!Array.isArray(studentAnswers)) return;

        let baseScore;
        let highlightBonus;
        let totalScore;
        let correctCount;

        const hasTeacherUpdatedScore = Boolean(student.scoreUpdateToken) && student.baseScore !== undefined;

        if (hasTeacherUpdatedScore) {
            baseScore = student.baseScore;
            highlightBonus = (student.highlightAnalysis && student.highlightAnalysis.score) || 0;
            totalScore = typeof student.totalScore === 'number'
                ? student.totalScore
                : (baseScore + highlightBonus);
            correctCount = Math.round((baseScore / 100) * questions.length);
        } else if (!answerKey && typeof student.baseScore === 'number') {
            baseScore = student.baseScore;
            highlightBonus = (student.highlightAnalysis && student.highlightAnalysis.score) || 0;
            totalScore = typeof student.totalScore === 'number'
                ? student.totalScore
                : (baseScore + highlightBonus);
            correctCount = Math.round((baseScore / 100) * questions.length);
        } else {
            correctCount = 0;
            const key = answerKey || [];
            studentAnswers.forEach((ans, index) => {
                if (index < questions.length && isReadingAnswerCorrect(key[index], ans)) {
                    correctCount++;
                }
            });
            baseScore = Math.round((correctCount / questions.length) * 100);
            highlightBonus = (student.highlightAnalysis && student.highlightAnalysis.score) || 0;
            totalScore = baseScore + highlightBonus;
        }

        const accuracy = Math.round((correctCount / questions.length) * 100);

        rankedStudents.push({
            name: student.name || '',
            correctCount,
            totalQuestions: questions.length,
            accuracy,
            baseScore,
            highlightBonus,
            totalScore,
            highlightAnalysis: student.highlightAnalysis || null,
            timestamp: student.timestamp,
            durationMs: student.durationMs || null,
        });
    });

    rankedStudents.sort((a, b) => {
        if (b.totalScore !== a.totalScore) {
            return b.totalScore - a.totalScore;
        }
        if (a.durationMs && b.durationMs) {
            return a.durationMs - b.durationMs;
        }
        if (a.durationMs && !b.durationMs) return -1;
        if (!a.durationMs && b.durationMs) return 1;
        if (a.timestamp && b.timestamp) {
            const timeA = a.timestamp.toMillis ? a.timestamp.toMillis() : new Date(a.timestamp).getTime();
            const timeB = b.timestamp.toMillis ? b.timestamp.toMillis() : new Date(b.timestamp).getTime();
            if (timeA !== timeB) {
                return timeA - timeB;
            }
        }
        return String(a.name).localeCompare(String(b.name));
    });

    rankedStudents.forEach((student, index) => {
        student.rank = index + 1;
    });

    return rankedStudents;
}

/**
 * 從完整排名列表中找出目前這位學生的即時名次與前後資訊。
 *
 * @param {Array<Object>} rankedStudents
 * @param {string} studentName
 * @param {number} [topLimit=10]
 * @returns {Object|null}
 */
export function findMyReadingRank(rankedStudents, studentName, topLimit = 10) {
    if (!studentName || !Array.isArray(rankedStudents) || rankedStudents.length === 0) {
        return null;
    }
    const entry = rankedStudents.find((s) => s.name === studentName);
    if (!entry) return null;

    return {
        entry,
        rank: entry.rank,
        totalCount: rankedStudents.length,
        inTop10: entry.rank <= topLimit,
        isOutsideTop10: entry.rank > topLimit,
    };
}

// 🆕 [V4.8.3] 畫太多不再一刀歸零：超過 60% 依覆蓋率打折（折數乘在五項合計上）。
//   超過 60% 時要有至少 8 個標註、分散 3 段以上，才算是邊讀邊畫；超過 90% 視為整篇塗滿。
export function highlightCoverageFactor(coverageRate, highlightCount, segmentCount) {
    const rate = Number(coverageRate) || 0;
    if (rate <= 60) return 1;
    if (rate > 90 || (Number(highlightCount) || 0) < 8 || (Number(segmentCount) || 0) < 3) return 0;
    if (rate <= 70) return 0.7;
    if (rate <= 80) return 0.5;
    return 0.3;
}

/**
 * 將學生本人的排名與筆記分析整理成可直接交給 buildHighlightBonusCardHtml 的資料。
 * 即使學生沒畫重點（highlightAnalysis 為 null），也會補上 0 分分析結構，確保一定能查詢。
 *
 * @param {Object|null} myRankInfo - findMyReadingRank 的回傳值
 * @returns {{ analysis: Object, opts: Object } | null}
 */
export function buildMyBonusModalPayload(myRankInfo) {
    if (!myRankInfo || !myRankInfo.entry) return null;
    const { entry, rank, totalCount } = myRankInfo;

    const raw = entry.highlightAnalysis || {};
    const rawBreakdown = raw.breakdown || {};
    const rawStats = raw.stats || {};

    const analysis = {
        score: Number(entry.highlightBonus ?? raw.score) || 0,
        breakdown: {
            colorDiversity: Number(rawBreakdown.colorDiversity) || 0,
            precision: Number(rawBreakdown.precision) || 0,
            segmentation: Number(rawBreakdown.segmentation) || 0,
            relevance: Number(rawBreakdown.relevance) || 0,
            timeDistribution: Number(rawBreakdown.timeDistribution) || 0,
        },
        stats: {
            highlightCount: Number(rawStats.highlightCount) || 0,
            colorCount: Number(rawStats.colorCount) || 0,
            coverageRate: Number(rawStats.coverageRate) || 0,
            segmentCount: Number(rawStats.segmentCount) || 0,
        },
    };

    const highlightCount = analysis.stats.highlightCount;
    const coverageRate = Math.round(analysis.stats.coverageRate);

    let tip;
    if (highlightCount === 0) {
        tip = '這次還沒使用螢光筆畫重點，下次邊讀邊用不同顏色標記關鍵句，就能拿額外加分喔！';
    } else if (coverageRate > 60) {
        tip = analysis.score > 0
            ? '你讀得很認真！下次只挑關鍵句畫在全文 60% 以內，加分就不會打折喔！'
            : '畫重點超過全文 60% 加分會打折或不計分，下次只挑關鍵句子畫，就能拿到完整加分喔！';
    } else if (analysis.score > 0) {
        tip = '筆記品質越好，加分越多！繼續保持！';
    } else {
        tip = '試著用 2 種以上顏色、分段落畫出與題目相關的關鍵句，下次就能拿到筆記加分喔！';
    }

    return {
        analysis,
        opts: {
            badge: `🏆 目前即時排名：第 ${rank} 名（共 ${totalCount} 人已交卷）`,
            title: '我的筆記加分分析',
            subtitle: `${entry.name} 的螢光筆畫重點表現`,
            scoreSummary: {
                baseScore: entry.baseScore,
                totalScore: entry.totalScore,
            },
            tip,
        },
    };
}
