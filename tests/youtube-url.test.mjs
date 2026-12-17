import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// youtube.js 是給擴充套件用的 .js（Node 預設不當模組），用資料網址載入同一份原始碼來測
const src = readFileSync(new URL('../chrome-extension/youtube.js', import.meta.url), 'utf8');
const { isYouTubeVideoUrl } = await import('data:text/javascript;base64,' + Buffer.from(src).toString('base64'));

test('一般影片頁、直播頁、行動版都算影片', () => {
    assert.equal(isYouTubeVideoUrl('https://www.youtube.com/watch?v=zPq3XAXfgKw'), true);
    assert.equal(isYouTubeVideoUrl('https://youtube.com/watch?v=zPq3XAXfgKw&t=14s'), true);
    assert.equal(isYouTubeVideoUrl('https://m.youtube.com/watch?v=zPq3XAXfgKw'), true);
    assert.equal(isYouTubeVideoUrl('https://www.youtube.com/live/abcdEFGH123'), true);
});

test('首頁、頻道頁、Shorts、YouTube Music 不算影片頁', () => {
    assert.equal(isYouTubeVideoUrl('https://www.youtube.com/'), false);
    assert.equal(isYouTubeVideoUrl('https://www.youtube.com/@tycsmes'), false);
    assert.equal(isYouTubeVideoUrl('https://www.youtube.com/watch'), false);
    assert.equal(isYouTubeVideoUrl('https://www.youtube.com/shorts/abcdEFGH123'), false);
    assert.equal(isYouTubeVideoUrl('https://music.youtube.com/watch?v=abc'), false);
});

test('長得像但不是 YouTube 的網址、壞掉的網址不算', () => {
    assert.equal(isYouTubeVideoUrl('https://evilyoutube.com/watch?v=abc'), false);
    assert.equal(isYouTubeVideoUrl('https://youtube.com.example.com/watch?v=abc'), false);
    assert.equal(isYouTubeVideoUrl(''), false);
    assert.equal(isYouTubeVideoUrl(undefined), false);
});
