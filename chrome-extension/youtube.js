// 剛好學擴充套件：YouTube 影片字幕（轉錄稿）擷取
//
// 做法：和老師平常的操作一樣，打開影片頁的「顯示轉錄稿」面板，再讀面板上顯示的文字。
// 不去呼叫 YouTube 的內部介面，也不偽裝成別的程式；影片沒有字幕就沒有轉錄稿，這時會回報讀不到。
//
// ⚠️ extractYouTubeTranscript 會被 chrome.scripting.executeScript 注入到網頁裡執行，
//    函式內不可使用外部變數或 import，所有邏輯（含小工具函式）都要寫在函式本體內。

// 是不是「YouTube 影片頁」（只認一般影片與直播；Shorts、YouTube Music 沒有轉錄稿）
export function isYouTubeVideoUrl(url) {
  try {
    const u = new URL(url);
    if (u.hostname !== 'youtube.com' && !u.hostname.endsWith('.youtube.com')) return false;
    if (u.hostname === 'music.youtube.com') return false;
    if (u.pathname === '/watch') return !!u.searchParams.get('v');
    return /^\/live\/[\w-]{6,}/.test(u.pathname);
  } catch (e) {
    return false;
  }
}

export async function extractYouTubeTranscript() {
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const title = (document.querySelector('meta[property="og:title"]')?.content || document.title || '')
    .replace(/\s*-\s*YouTube\s*$/, '').trim();
  const url = location.href;

  // YouTube 有新舊兩種轉錄稿版型：舊版 ytd-transcript-segment-renderer，新版 transcript-segment-view-model
  const SEGMENT = 'transcript-segment-view-model, ytd-transcript-segment-renderer';
  const OPEN_LABEL = /(顯示|显示|show|open)\s*(轉錄稿|转录稿|字幕記錄|字幕记录|transcript)/i;
  const CLOSE_LABEL = /關閉|关闭|隱藏|隐藏|close|hide/i;

  const isShown = (el) => !!(el && (el.offsetWidth || el.offsetHeight || el.getClientRects().length));
  const labelOf = (el) => (el.getAttribute('aria-label') || el.textContent || '').replace(/\s+/g, ' ').trim();

  // 只讀「畫面上看得到」的段落：面板關掉後舊段落仍留在網頁裡，可能是上一支影片的字幕
  const readSegments = () => {
    const lines = [];
    document.querySelectorAll(SEGMENT).forEach((seg) => {
      if (!isShown(seg)) return;
      const textEl = seg.querySelector('.segment-text') || seg.querySelector('span[role="text"]');
      let t = textEl
        ? textEl.textContent
        : (seg.innerText || '').replace(/^\s*\d+:\d{2}(:\d{2})?\s*/, ''); // 沒找到文字節點時，去掉開頭的時間碼
      t = t.replace(/\s+/g, ' ').trim();
      if (t) lines.push(t);
    });
    return lines;
  };

  const findOpenButton = () => {
    const scoped = document.querySelector('ytd-video-description-transcript-section-renderer button');
    if (scoped) return scoped;
    return [...document.querySelectorAll('button, [role="button"]')]
      .find((b) => { const l = labelOf(b); return OPEN_LABEL.test(l) && !CLOSE_LABEL.test(l); }) || null;
  };

  // 防呆：影片剛切換、頁面還沒更新完時（播放器已換成新影片，網頁標題還是舊的），
  // 轉錄稿面板可能還留著上一支影片的字幕，這時寧可請老師等一下，也不要拿錯的字幕出題
  const norm = (s) => String(s || '').replace(/\s+/g, '');
  const pageMatchesPlayer = () => {
    const player = document.getElementById('movie_player');
    const data = player && typeof player.getVideoData === 'function' ? player.getVideoData() : null;
    if (!data || !data.title) return true; // 讀不到播放器資訊就不擋
    return norm(document.title).includes(norm(data.title));
  };
  for (let i = 0; i < 12 && !pageMatchesPlayer(); i++) await sleep(250); // 最多等 3 秒讓頁面更新
  if (!pageMatchesPlayer()) return { ok: false, reason: 'not-ready', title, url };

  // 轉錄稿面板已經開著（老師自己先打開的）就直接讀
  let lines = readSegments();
  let weOpenedPanel = false;
  let expandedDescription = null;

  if (!lines.length) {
    let btn = findOpenButton();
    // 按鈕藏在還沒展開的影片簡介裡：先按「更多」展開，讀完再收回去
    if (!btn || !isShown(btn)) {
      const expander = document.querySelector('ytd-text-inline-expander #expand, #description-inline-expander #expand, #description #expand');
      if (expander && isShown(expander)) {
        expander.click();
        expandedDescription = document.querySelector('ytd-text-inline-expander #collapse, #description-inline-expander #collapse, #description #collapse');
        await sleep(500);
        btn = findOpenButton();
      }
    }
    if (!btn) {
      if (expandedDescription && isShown(expandedDescription)) {
        try { expandedDescription.click(); } catch (e) { /* 收不回去就算了 */ }
      }
      return { ok: false, reason: 'no-button', title, url };
    }

    btn.click();
    weOpenedPanel = true;

    // 等字幕載入：有內容且連續兩次數量不變才算完成，最多等 10 秒
    // （至少等 1 秒，讓 YouTube 有時間把舊影片的內容換成這支影片的）
    let lastCount = -1;
    let stable = 0;
    for (let i = 0; i < 40; i++) {
      await sleep(250);
      lines = readSegments();
      if (lines.length && lines.length === lastCount) {
        stable += 1;
        if (stable >= 2 && i >= 3) break;
      } else {
        stable = 0;
      }
      lastCount = lines.length;
    }
  }

  // 恢復老師原本的畫面：我們打開的轉錄稿面板關掉、展開的簡介收回去
  if (weOpenedPanel) {
    try {
      const seg = document.querySelector(SEGMENT);
      const panel = seg && seg.closest('ytd-engagement-panel-section-list-renderer');
      const closeBtn = panel && [...panel.querySelectorAll('button')].find((b) => /^(關閉|关闭|close)/i.test(labelOf(b)));
      if (closeBtn) closeBtn.click();
    } catch (e) { /* 關不掉就留著，不影響結果 */ }
  }
  if (expandedDescription && isShown(expandedDescription)) {
    try { expandedDescription.click(); } catch (e) { /* 收不回去就算了 */ }
  }

  // 字幕裡的 [音樂]、♪ 這類標記不是內容，拿掉
  const text = lines
    .map((l) => l.replace(/[\[［(（]\s*(音樂|音乐|掌聲|掌声|笑聲|笑声|Music|Applause|Laughter)\s*[\]］)）]/gi, '').replace(/[♪♫]/g, '').trim())
    .filter(Boolean)
    .join('\n');

  if (!text) return { ok: false, reason: weOpenedPanel ? 'empty' : 'no-button', title, url };
  return { ok: true, kind: 'youtube', text, title, url, segments: lines.length };
}
