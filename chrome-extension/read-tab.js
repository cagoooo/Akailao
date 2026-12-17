// 剛好學擴充套件：讀取目前分頁內容（側邊欄按鈕與右鍵選單共用）
//   1) 老師有反白選取文字 → 以選取內容為準
//   2) YouTube 影片頁 → 讀影片字幕（轉錄稿）
//   3) 其他網頁 → 擷取文章主體
import { extractPageContent } from './extract.js';
import { isYouTubeVideoUrl, extractYouTubeTranscript } from './youtube.js';

export async function readTabContent(tab) {
  const [res] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractPageContent });
  const page = res?.result || null;
  if (page?.kind === 'selection' || !isYouTubeVideoUrl(tab.url || page?.url)) return page;

  // YouTube 影片頁：整頁文字只有標題、簡介、推薦影片，沒有影片內容，改讀字幕
  const [ytRes] = await chrome.scripting.executeScript({ target: { tabId: tab.id }, func: extractYouTubeTranscript });
  const yt = ytRes?.result;
  if (yt?.ok) return yt;
  return {
    kind: 'youtube-none',
    reason: yt?.reason || 'unknown',
    text: '',
    title: yt?.title || page?.title || '',
    url: tab.url || page?.url || ''
  };
}
