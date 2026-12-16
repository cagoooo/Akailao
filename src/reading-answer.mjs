// 🆕 NEW [v4.10.0] 閱讀測驗正解判斷（純邏輯模組，供老師端、學生端與單元測試共用）
//
// 題目的正解有三種：
//   單一正解：correctAnswer = 2
//   多個都算對：correctAnswer = 2、acceptedAnswers = [2, 4]（correctAnswer 放第一個，舊版網頁仍認得）
//   送分題：correctAnswer = 0
// 「正解鍵」(key) 是上述的精簡寫法：數字（含 0＝送分）或陣列。

/** 取出一題的正解鍵 */
export function readingAnswerKey(question) {
    const primary = question?.correctAnswer;
    const list = question?.acceptedAnswers;
    // 清單裡沒有主要正解＝別處只改了 correctAnswer，清單已過期，以 correctAnswer 為準
    if (primary !== 0 && Array.isArray(list) && list.map(Number).includes(Number(primary))) {
        return list.map(Number);
    }
    return primary;
}

/** 學生選的 ans 算不算對（送分題一律算對） */
export function isReadingAnswerCorrect(key, ans) {
    if (key === 0) return true;
    if (Array.isArray(key)) return key.includes(Number(ans));
    return key !== undefined && key !== null && Number(ans) === Number(key);
}

/** 正解鍵轉成清單；送分題回傳空陣列 */
export function readingAnswerList(key) {
    return [].concat(key ?? []).map(Number).filter(n => n > 0);
}

/** 正解鍵是否完全相同（不看順序） */
export function isSameReadingAnswer(a, b) {
    if (a === 0 || b === 0) return a === b;
    const sorted = key => readingAnswerList(key).sort((x, y) => x - y).join(',');
    return sorted(a) === sorted(b);
}

/** 把正解鍵寫回題目物件 */
export function setReadingAnswer(question, key) {
    const list = readingAnswerList(key).sort((x, y) => x - y);
    question.correctAnswer = key === 0 ? 0 : list[0];
    if (key !== 0 && list.length > 1) question.acceptedAnswers = list;
    else delete question.acceptedAnswers;
}

/** 給老師看的文字：「2」「2、4」「送分」 */
export function formatReadingAnswer(key, prefix = '') {
    if (key === 0) return '送分';
    return readingAnswerList(key).map(n => `${prefix}${n}`).join('、');
}
