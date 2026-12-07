const RETRY_DELAYS_MS = [1500, 4000];
const OFFLINE_WAIT_MS = 15000;

export function waitForAuthRetry(delay, browserWindow = window, connection = navigator) {
    if (connection.onLine) return new Promise(resolve => setTimeout(resolve, delay));
    return new Promise(resolve => {
        const done = () => {
            clearTimeout(timer);
            browserWindow.removeEventListener('online', done);
            resolve();
        };
        const timer = setTimeout(done, OFFLINE_WAIT_MS);
        browserWindow.addEventListener('online', done, { once: true });
        if (connection.onLine) done();
    });
}

export async function retryAuthNetwork(operation, wait = waitForAuthRetry) {
    for (let attempt = 0; ; attempt++) {
        try {
            return await operation();
        } catch (error) {
            if (error?.code !== 'auth/network-request-failed' || attempt >= RETRY_DELAYS_MS.length) throw error;
            await wait(RETRY_DELAYS_MS[attempt]);
        }
    }
}

export function createSharedSignIn(operation, wait = waitForAuthRetry) {
    let inFlight;
    return function ensureSignIn() {
        if (!inFlight) {
            inFlight = retryAuthNetwork(operation, wait).finally(() => { inFlight = null; });
        }
        return inFlight;
    };
}
