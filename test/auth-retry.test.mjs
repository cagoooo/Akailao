import test from 'node:test';
import assert from 'node:assert/strict';
import { createSharedSignIn, retryAuthNetwork, waitForAuthRetry } from '../src/auth-retry.mjs';

const networkFailure = () => Object.assign(new Error('network failed'), { code: 'auth/network-request-failed' });

test('startup and classroom join wait for the same retry and get one identity', async () => {
    const waits = [];
    let attempts = 0;
    const user = { uid: 'synthetic-user' };
    const signIn = createSharedSignIn(async () => {
        if (++attempts === 1) throw networkFailure();
        return user;
    }, async delay => waits.push(delay));

    const startup = signIn();
    const classroomJoin = signIn();
    assert.strictEqual(startup, classroomJoin);
    const both = await Promise.all([startup, classroomJoin]);
    assert.deepEqual(both, [user, user]);
    assert.equal(attempts, 2);
    assert.deepEqual(waits, [1500]);
});

test('persistent network failure retries twice, then a manual retry can start', async () => {
    let attempts = 0;
    const waits = [];
    const signIn = createSharedSignIn(async () => {
        if (++attempts < 4) throw networkFailure();
        return 'ok';
    }, async delay => waits.push(delay));
    await assert.rejects(signIn(), { code: 'auth/network-request-failed' });
    assert.equal(attempts, 3);
    assert.deepEqual(waits, [1500, 4000]);
    assert.equal(await signIn(), 'ok');
});

test('permission or configuration errors are not retried', async () => {
    let attempts = 0;
    await assert.rejects(retryAuthNetwork(async () => {
        attempts++;
        throw Object.assign(new Error('disabled'), { code: 'auth/operation-not-allowed' });
    }, async () => assert.fail('unexpected retry')), { code: 'auth/operation-not-allowed' });
    assert.equal(attempts, 1);
});

test('offline retry resumes on reconnect and removes its listener', async () => {
    const events = new EventTarget();
    let listenerRemoved = false;
    const original = events.removeEventListener.bind(events);
    events.removeEventListener = (...args) => {
        listenerRemoved = true;
        original(...args);
    };
    const connection = { onLine: false };
    const wait = waitForAuthRetry(1500, events, connection);
    connection.onLine = true;
    events.dispatchEvent(new Event('online'));
    await wait;
    assert.equal(listenerRemoved, true);
});
