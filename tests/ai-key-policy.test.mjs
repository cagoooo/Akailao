import test from 'node:test';
import assert from 'node:assert/strict';
import {
    GEMINI_MODEL_CHAIN,
    GEMINI_DEFAULT_MODEL,
    looksLikeApiKey,
    normalizeAiSettings,
    isOwnGeminiKeyReady,
    buildGeminiModelChain,
    getGeminiApiUrl,
    fetchGeminiWithModelFallback,
    buildPersonalKeyNoticeHtml,
} from '../src/ai-key-policy.mjs';

test('預設模型優先使用 gemini-3.5-flash-lite，並以 gemini-3.1-flash-lite 作為備援', () => {
    assert.equal(GEMINI_DEFAULT_MODEL, 'gemini-3.5-flash-lite');
    assert.deepEqual(GEMINI_MODEL_CHAIN, ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
    assert.deepEqual(buildGeminiModelChain(), ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite']);
    assert.deepEqual(buildGeminiModelChain('gemini-3.1-flash-lite'), ['gemini-3.1-flash-lite', 'gemini-3.5-flash-lite']);
});

test('looksLikeApiKey 拒絕空值、過短、含空白、舊內建遮罩與佔位符', () => {
    assert.equal(looksLikeApiKey(''), false);
    assert.equal(looksLikeApiKey('12345678'), false);
    assert.equal(looksLikeApiKey('__GEMINI_API_KEY__'), false);
    assert.equal(looksLikeApiKey('●●●●●●系統分流服務 (已內建)●●●●●●'), false);
    assert.equal(looksLikeApiKey('TEST_KEY with spaces 1234567890'), false);
    assert.equal(looksLikeApiKey('short_key_12345'), false);
    assert.equal(looksLikeApiKey('TEST_PERSONAL_GEMINI_KEY_1234567890'), true);
    assert.equal(looksLikeApiKey('AQ.Ab8RN6FakeNonAizaFormatKey1234567890'), true);
});

test('normalizeAiSettings 一律強制切到 gemini-custom，不允許任何內建共用模式', () => {
    assert.deepEqual(normalizeAiSettings(null), {
        aiSource: 'gemini-custom',
        geminiApiKey: '',
    });
    assert.deepEqual(normalizeAiSettings({ aiSource: 'gemini-default', geminiApiKey: '' }), {
        aiSource: 'gemini-custom',
        geminiApiKey: '',
    });
    assert.deepEqual(normalizeAiSettings({ aiSource: 'gemini-default', geminiApiKey: '__GEMINI_API_KEY__' }), {
        aiSource: 'gemini-custom',
        geminiApiKey: '',
    });
    assert.deepEqual(
        normalizeAiSettings({ aiSource: 'gemini-default', geminiApiKey: '  TEST_PERSONAL_GEMINI_KEY_1234567890  ' }),
        {
            aiSource: 'gemini-custom',
            geminiApiKey: 'TEST_PERSONAL_GEMINI_KEY_1234567890',
        }
    );
});

test('isOwnGeminiKeyReady 僅在設定了有效個人金鑰時回傳 true', () => {
    assert.equal(isOwnGeminiKeyReady({ aiSource: 'gemini-custom', geminiApiKey: '' }), false);
    assert.equal(isOwnGeminiKeyReady({ aiSource: 'gemini-default', geminiApiKey: '' }), false);
    assert.equal(isOwnGeminiKeyReady({ aiSource: 'gemini-custom', geminiApiKey: 'TEST_PERSONAL_GEMINI_KEY_1234567890' }), true);
});

test('fetchGeminiWithModelFallback 沒有個人金鑰時直接拋錯，絕不發送請求', async () => {
    let called = 0;
    await assert.rejects(
        () => fetchGeminiWithModelFallback({
            apiKey: '',
            payload: { contents: [] },
            fetchFn: async () => { called += 1; return { ok: true, status: 200 }; },
        }),
        /API KEY/
    );
    assert.equal(called, 0);
});

test('fetchGeminiWithModelFallback 遇 404 或 503 自動改試備援模型，遇 403 不重複嘗試', async () => {
    const urls = [];
    const res404Fallback = await fetchGeminiWithModelFallback({
        apiKey: 'TEST_PERSONAL_GEMINI_KEY_1234567890',
        payload: { contents: [{ role: 'user', parts: [{ text: 'hi' }] }] },
        fetchFn: async (url) => {
            urls.push(url);
            if (urls.length === 1) return { ok: false, status: 404, text: async () => '{"error":{"message":"not found"}}' };
            return { ok: true, status: 200, json: async () => ({ candidates: [] }) };
        },
    });
    assert.equal(res404Fallback.ok, true);
    assert.equal(urls.length, 2);
    assert.equal(urls[0], getGeminiApiUrl('TEST_PERSONAL_GEMINI_KEY_1234567890', 'gemini-3.5-flash-lite'));
    assert.equal(urls[1], getGeminiApiUrl('TEST_PERSONAL_GEMINI_KEY_1234567890', 'gemini-3.1-flash-lite'));

    const forbiddenUrls = [];
    const res403 = await fetchGeminiWithModelFallback({
        apiKey: 'TEST_PERSONAL_GEMINI_KEY_1234567890',
        payload: { contents: [] },
        fetchFn: async (url) => {
            forbiddenUrls.push(url);
            return { ok: false, status: 403, text: async () => '{"error":{"message":"forbidden"}}' };
        },
    });
    assert.equal(res403.status, 403);
    assert.equal(forbiddenUrls.length, 1);
});

test('buildPersonalKeyNoticeHtml 清楚提示改用個人 Gmail 金鑰，不出現共用額度或每天 3 次字樣', () => {
    const unsetBtn = buildPersonalKeyNoticeHtml({ hasKey: false, forGuide: false, inExtension: false });
    assert.match(unsetBtn, /個人 Gmail/);
    assert.match(unsetBtn, /ai-key-inline-btn/);
    assert.doesNotMatch(unsetBtn, /共用 AI|每天 3 次|每天3次/);

    const setBtn = buildPersonalKeyNoticeHtml({ hasKey: true, forGuide: false, inExtension: false });
    assert.match(setBtn, /已設定個人 Gemini 金鑰/);
    assert.doesNotMatch(setBtn, /共用 AI|每天 3 次/);

    const extBtn = buildPersonalKeyNoticeHtml({ hasKey: false, forGuide: false, inExtension: true });
    assert.equal(extBtn, '');

    const guideUnset = buildPersonalKeyNoticeHtml({ hasKey: false, forGuide: true, inExtension: false });
    assert.match(guideUnset, /不提供共用金鑰|不內建/);
    assert.match(guideUnset, /個人 Gmail/);
});
