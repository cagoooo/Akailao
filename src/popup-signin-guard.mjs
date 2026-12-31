// 🆕 [V4.11.1] 同一時間只準備一個 Google 登入視窗。
//     按下登入到視窗跳出來之間，Firebase 要先載入 Google 元件、等 App Check 票證（網路慢時好幾秒，畫面沒動靜）。
//     這段時間又按一次，Firebase 會取消第一次、但第一次仍會繼續開出視窗，那個視窗關掉約 8～10 秒後就丟出
//     「INTERNAL ASSERTION FAILED: Pending promise was never set」（Firebase 11 的已知問題，13.5.1 才完整修正）。
//     視窗打開之後再按一次是安全的（Firebase 會關掉舊視窗重開），所以只擋「還沒打開」這一段。
const OPENING_MAX_MS = 15000;

export function createPopupSignInGuard(browserWindow = window, maxOpeningMs = OPENING_MAX_MS) {
    const page = browserWindow.document;
    let current = null;

    async function run(signIn) {
        const attempt = current = {};
        const nativeOpen = browserWindow.open;
        const watchedOpen = (...args) => {
            release();
            return nativeOpen.apply(browserWindow, args);
        };
        const release = () => {
            clearTimeout(timer);
            if (browserWindow.open === watchedOpen) browserWindow.open = nativeOpen;
            browserWindow.removeEventListener('blur', release);
            page.removeEventListener('visibilitychange', onVisibilityChange);
            if (current === attempt) current = null;
        };
        const onVisibilityChange = () => { if (page.visibilityState === 'hidden') release(); };
        // Firebase 真的開視窗的那一刻就解除；用完立刻還原
        browserWindow.open = watchedOpen;
        // iPhone 主畫面 App 用點連結的方式開登入頁，不會呼叫 window.open，改看原網頁失焦或被藏到背景
        browserWindow.addEventListener('blur', release);
        page.addEventListener('visibilitychange', onVisibilityChange);
        const timer = setTimeout(release, maxOpeningMs); // 保險：偵測不到視窗打開也不會一直鎖著
        try {
            return await signIn();
        } finally {
            release();
        }
    }

    return { run, isOpening: () => current !== null };
}
