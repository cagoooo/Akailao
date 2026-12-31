import test from 'node:test';
import assert from 'node:assert/strict';
import { createPopupSignInGuard } from '../src/popup-signin-guard.mjs';

function fakeWindow() {
    const win = new EventTarget();
    win.document = new EventTarget();
    win.document.visibilityState = 'visible';
    win.open = (...args) => ({ args });
    return win;
}
function deferred() {
    let resolve, reject;
    const promise = new Promise((res, rej) => { resolve = res; reject = rej; });
    return { promise, resolve, reject };
}

test('登入視窗還沒打開前算「準備中」，登入結束就解除', async () => {
    const guard = createPopupSignInGuard(fakeWindow());
    assert.equal(guard.isOpening(), false);
    const login = deferred();
    const done = guard.run(() => login.promise);
    assert.equal(guard.isOpening(), true);
    login.resolve('測試老師');
    assert.equal(await done, '測試老師');
    assert.equal(guard.isOpening(), false);
});

test('登入函式在點擊當下就執行，瀏覽器才不會擋掉彈出視窗', () => {
    let called = false;
    createPopupSignInGuard(fakeWindow()).run(() => { called = true; return Promise.resolve(); });
    assert.equal(called, true);
});

test('登入失敗原樣往外丟，並解除準備中', async () => {
    const guard = createPopupSignInGuard(fakeWindow());
    const error = Object.assign(new Error('blocked'), { code: 'auth/popup-blocked' });
    await assert.rejects(guard.run(() => Promise.reject(error)), e => e === error);
    assert.equal(guard.isOpening(), false);
});

test('登入視窗一打開就解除，關掉視窗後可以馬上再按', async () => {
    const win = fakeWindow();
    const nativeOpen = win.open;
    const guard = createPopupSignInGuard(win);
    const login = deferred();
    const done = guard.run(() => login.promise);
    const popup = win.open('https://example.test/login', 'name', 'width=500');
    assert.deepEqual(popup.args, ['https://example.test/login', 'name', 'width=500'], '參數與回傳值原樣轉交');
    assert.equal(guard.isOpening(), false);
    assert.equal(win.open, nativeOpen, '用完立刻還原瀏覽器原本的開視窗功能');
    login.resolve();
    await done;
});

test('登入失敗、沒有打開視窗，也會還原瀏覽器的開視窗功能', async () => {
    const win = fakeWindow();
    const nativeOpen = win.open;
    await assert.rejects(createPopupSignInGuard(win).run(() => Promise.reject(new Error('network'))));
    assert.equal(win.open, nativeOpen);
});

test('原網頁失去焦點也算已打開（iPhone 主畫面 App 不走一般開視窗）', async () => {
    const win = fakeWindow();
    const guard = createPopupSignInGuard(win);
    const login = deferred();
    const done = guard.run(() => login.promise);
    win.dispatchEvent(new Event('blur'));
    assert.equal(guard.isOpening(), false);
    login.resolve();
    await done;
});

test('手機把登入開成新分頁（原網頁被藏到背景）也算已打開', async () => {
    const win = fakeWindow();
    const guard = createPopupSignInGuard(win);
    const login = deferred();
    const done = guard.run(() => login.promise);
    win.document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(guard.isOpening(), true, '網頁仍看得到，不能提早解除');
    win.document.visibilityState = 'hidden';
    win.document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(guard.isOpening(), false);
    login.resolve();
    await done;
});

test('舊的一次結束時，不會解除新的一次', async () => {
    const win = fakeWindow();
    const guard = createPopupSignInGuard(win);
    const first = deferred(), second = deferred();
    const firstDone = guard.run(() => first.promise);
    win.dispatchEvent(new Event('blur'));
    const secondDone = guard.run(() => second.promise);
    first.resolve();
    await firstDone;
    assert.equal(guard.isOpening(), true);
    second.resolve();
    await secondDone;
    assert.equal(guard.isOpening(), false);
});

test('一直沒打開也不會永遠鎖住', async () => {
    const guard = createPopupSignInGuard(fakeWindow(), 20);
    const login = deferred();
    const done = guard.run(() => login.promise);
    await new Promise(r => setTimeout(r, 60));
    assert.equal(guard.isOpening(), false);
    login.resolve();
    await done;
});
