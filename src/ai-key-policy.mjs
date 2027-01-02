// 🆕 [V4.12.0] 剛好學 AI 產題與分析全面改為「老師自備個人 Gemini API Key」：
//     不內建、不提供開發者共用金鑰，與 Chrome 擴充套件規則完全一致。
//     優先使用 gemini-3.5-flash-lite，遇 404/503 自動改試備援模型 gemini-3.1-flash-lite。

export const GEMINI_MODEL_CHAIN = ['gemini-3.5-flash-lite', 'gemini-3.1-flash-lite'];
export const GEMINI_DEFAULT_MODEL = GEMINI_MODEL_CHAIN[0];

const REJECTED_PLACEHOLDERS = new Set([
    '12345678',
    '__GEMINI_API_KEY__',
    '●●●●●●系統分流服務 (已內建)●●●●●●',
]);

export function looksLikeApiKey(key) {
    if (typeof key !== 'string') return false;
    const trimmed = key.trim();
    if (trimmed.length < 20) return false;
    if (/\s/.test(trimmed)) return false;
    if (REJECTED_PLACEHOLDERS.has(trimmed)) return false;
    if (trimmed.startsWith('__') && trimmed.endsWith('__')) return false;
    return true;
}

export function normalizeAiSettings(raw) {
    const rawKey = typeof raw?.geminiApiKey === 'string' ? raw.geminiApiKey.trim() : '';
    return {
        aiSource: 'gemini-custom',
        geminiApiKey: looksLikeApiKey(rawKey) ? rawKey : '',
    };
}

export function isOwnGeminiKeyReady(settings) {
    return looksLikeApiKey(settings?.geminiApiKey);
}

export function buildGeminiModelChain(preferredModel) {
    const list = [];
    if (preferredModel && typeof preferredModel === 'string') {
        list.push(preferredModel.trim());
    }
    for (const m of GEMINI_MODEL_CHAIN) {
        if (!list.includes(m)) list.push(m);
    }
    return list;
}

export function getGeminiApiUrl(apiKey, model = GEMINI_DEFAULT_MODEL) {
    return `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
}

const FALLBACK_STATUSES = new Set([404, 503]);

export async function fetchGeminiWithModelFallback({
    apiKey,
    payload,
    model,
    fetchFn = fetch,
}) {
    const cleanKey = typeof apiKey === 'string' ? apiKey.trim() : '';
    if (!looksLikeApiKey(cleanKey)) {
        const err = new Error('🔑 請先設定您個人帳號的免費 Gemini API KEY，才能使用 AI 產題功能。');
        err.code = 'akailao/missing-api-key';
        throw err;
    }

    const models = buildGeminiModelChain(model);
    let lastResponse = null;
    let lastError = null;

    for (let i = 0; i < models.length; i += 1) {
        const currentModel = models[i];
        const hasNext = i < models.length - 1;
        try {
            const response = await fetchFn(getGeminiApiUrl(cleanKey, currentModel), {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload),
            });
            lastResponse = response;
            if (response.ok) return response;
            if (!FALLBACK_STATUSES.has(response.status) || !hasNext) {
                return response;
            }
        } catch (err) {
            lastError = err;
            if (!hasNext) throw err;
        }
    }

    if (lastResponse) return lastResponse;
    throw lastError || new Error('Gemini API 連線失敗');
}

export function buildPersonalKeyNoticeHtml({ hasKey, forGuide = false, inExtension = false }) {
    if (inExtension && !forGuide) return '';
    if (forGuide) {
        if (hasKey) {
            return '✅ 目前已設定<strong>你自己的 Gemini 金鑰</strong>（只存在這台電腦的瀏覽器，直接連到 Google，不經過開發者伺服器）。';
        }
        return '🔑 剛好學 AI 出題與分析<strong>不提供共用金鑰</strong>，全面改用<strong>你自己的免費 Gemini 金鑰</strong>。請用<strong>個人 Gmail 帳號</strong>申請（不要用學校信箱），金鑰只存在這台電腦的瀏覽器。';
    }
    if (hasKey) {
        return '✅ 已設定個人 Gemini 金鑰（直連 Google，不經過開發者伺服器）· <button type="button" class="ai-key-inline-btn">更換金鑰</button>';
    }
    return '🔑 AI 出題需使用你自己的免費 Gemini 金鑰（請用<strong>個人 Gmail</strong> 申請，不要用學校信箱）· <button type="button" class="ai-key-inline-btn">點此設定</button>';
}
