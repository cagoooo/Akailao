# -*- coding: utf-8 -*-
"""剛好學 Chrome 擴充套件：打包 → 上傳商店草稿 → 送審。

用法（在 H:\\Akailao 底下）：
    py -3 release/publish_extension.py --dry-run     # 只打包驗證，不上傳
    py -3 release/publish_extension.py               # 上傳到商店草稿，不送審
    py -3 release/publish_extension.py --publish     # 上傳並送審

事前要求：
  - 先把 chrome-extension/manifest.json 的版本改好（要比商店已發布的版本高）、commit、push。
  - 服務帳戶金鑰放在專案外面：C:\\Users\\smes\\.config\\chrome-webstore\\service-account.json
  - 發布者編號放在專案外面：同資料夾的 publisher_id.txt（只有一行；它不是密碼，但不要提交進 repo）
  - 商店還在「待審查」時上傳會被擋（400），要先到後台「取消審查」。
腳本不會印出權杖或金鑰內容，也不會執行 git。
"""
import argparse
import json
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
import zipfile
from pathlib import Path

ITEM_ID = 'ppkhnnjlbgjhdmellcikhlabhmhkehne'
ROOT = Path(__file__).resolve().parent.parent
EXT_DIR = ROOT / 'chrome-extension'
DIST_DIR = ROOT / 'release' / 'dist'
CONFIG_DIR = Path.home() / '.config' / 'chrome-webstore'
SERVICE_ACCOUNT = CONFIG_DIR / 'service-account.json'
PUBLISHER_FILE = CONFIG_DIR / 'publisher_id.txt'

# 與 deploy.yml 的備用壓縮檔一致：不放 README.md；另外排除隱藏檔與開發雜物
SKIP_NAMES = {'readme.md', 'thumbs.db', '.ds_store'}

NODE_SIGN = r'''
const fs = require("fs"), crypto = require("crypto"), https = require("https");
const sa = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const b64 = (x) => (Buffer.isBuffer(x) ? x : Buffer.from(x)).toString("base64").replace(/=+$/g, "").replace(/\+/g, "-").replace(/\//g, "_");
const now = Math.floor(Date.now() / 1000);
const head = b64(JSON.stringify({ alg: "RS256", typ: "JWT" }));
const claim = b64(JSON.stringify({ iss: sa.client_email, scope: "https://www.googleapis.com/auth/chromewebstore", aud: "https://oauth2.googleapis.com/token", iat: now, exp: now + 3600 }));
const s = crypto.createSign("RSA-SHA256"); s.update(head + "." + claim);
const assertion = head + "." + claim + "." + b64(s.sign(sa.private_key));
const body = "grant_type=" + encodeURIComponent("urn:ietf:params:oauth:grant-type:jwt-bearer") + "&assertion=" + encodeURIComponent(assertion);
const req = https.request({ hostname: "oauth2.googleapis.com", path: "/token", method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded", "Content-Length": Buffer.byteLength(body) } }, (res) => {
  let d = ""; res.on("data", (c) => d += c);
  res.on("end", () => { if (res.statusCode !== 200) { console.error("token_http_" + res.statusCode); process.exit(1); } const j = JSON.parse(d); if (!j.access_token) process.exit(1); process.stdout.write(j.access_token); });
});
req.on("error", () => process.exit(1)); req.write(body); req.end();
'''


def say(msg):
    print(msg, flush=True)


def read_manifest():
    return json.loads((EXT_DIR / 'manifest.json').read_text(encoding='utf-8'))


def build_zip(version):
    DIST_DIR.mkdir(parents=True, exist_ok=True)
    zip_path = DIST_DIR / f'akailao-extension-v{version}.zip'
    if zip_path.exists():
        zip_path.unlink()
    names = []
    with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(EXT_DIR.rglob('*')):
            if not p.is_file():
                continue
            rel = p.relative_to(EXT_DIR).as_posix()
            if p.name.lower() in SKIP_NAMES or any(part.startswith('.') for part in rel.split('/')):
                continue
            zf.write(p, rel)
            names.append(rel)
    with zipfile.ZipFile(zip_path) as zf:
        m = json.loads(zf.read('manifest.json').decode('utf-8'))
        if m.get('version') != version:
            raise SystemExit(f'驗證失敗：壓縮檔版本 {m.get("version")}，預期 {version}')
        if m.get('update_url'):
            raise SystemExit('驗證失敗：商店版不應自帶 update_url')
        if any('\\' in n for n in zf.namelist()):
            raise SystemExit('驗證失敗：壓縮檔含反斜線路徑')
    return zip_path, names


def get_token():
    if not SERVICE_ACCOUNT.exists():
        raise SystemExit(f'找不到服務帳戶金鑰：{SERVICE_ACCOUNT}')
    with tempfile.TemporaryDirectory() as td:
        js = Path(td) / 'sign.js'
        js.write_text(NODE_SIGN, encoding='utf-8')
        r = subprocess.run(['node', str(js), str(SERVICE_ACCOUNT)], capture_output=True, text=True)
    if r.returncode != 0 or not r.stdout.strip():
        raise SystemExit('用服務帳戶換權杖失敗（確認該帳戶已綁定開發人員資訊主頁）')
    return r.stdout.strip()


def publisher_id():
    if not PUBLISHER_FILE.exists():
        raise SystemExit(f'找不到發布者編號檔：{PUBLISHER_FILE}')
    return PUBLISHER_FILE.read_text(encoding='utf-8').strip()


def call(method, url, token, data=None, content_type=None):
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header('Authorization', 'Bearer ' + token)
    if content_type:
        req.add_header('Content-Type', content_type)
    try:
        with urllib.request.urlopen(req, timeout=120) as resp:
            body = resp.read().decode('utf-8') or '{}'
            return json.loads(body)
    except urllib.error.HTTPError as e:
        raise SystemExit(f'商店介面回傳狀態碼 {e.code}（上傳時 400 多半是上一版還在待審查，請先到後台取消審查）')


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--dry-run', action='store_true', help='只打包驗證，不上傳')
    ap.add_argument('--publish', action='store_true', help='上傳後送審')
    args = ap.parse_args()

    version = read_manifest()['version']
    say(f'目前 manifest 版本：{version}')
    zip_path, names = build_zip(version)
    say(f'已打包 {len(names)} 個檔案：{zip_path}')
    say('  ' + '、'.join(names))
    if args.dry_run:
        say('試跑模式：沒有上傳。')
        return

    token = get_token()
    pub = publisher_id()
    base = f'https://chromewebstore.googleapis.com'
    say('正在上傳到商店草稿…')
    res = call('POST', f'{base}/upload/v2/publishers/{pub}/items/{ITEM_ID}:upload', token,
               data=zip_path.read_bytes(), content_type='application/zip')
    state = res.get('uploadState', '')
    for _ in range(20):
        if 'IN_PROGRESS' not in state:
            break
        time.sleep(3)
        res = call('GET', f'{base}/v2/publishers/{pub}/items/{ITEM_ID}:fetchStatus', token)
        state = res.get('uploadState', '')
    if 'IN_PROGRESS' in state:
        raise SystemExit('上傳仍在處理中，請稍後到開發人員資訊主頁查看')
    if state and state not in ('SUCCESS', 'SUCCEEDED', 'UPLOAD_SUCCESS'):
        raise SystemExit(f'上傳狀態不成功：{state}')
    say(f'上傳完成（狀態 {state}），商店讀到的套件版本：{res.get("crxVersion", "未回報")}')

    if not args.publish:
        say('尚未送審（沒有加 --publish）。')
        return
    res = call('POST', f'{base}/v2/publishers/{pub}/items/{ITEM_ID}:publish', token,
               data=json.dumps({'publishType': 'DEFAULT_PUBLISH'}).encode('utf-8'),
               content_type='application/json; charset=utf-8')
    say(f'送審狀態：{res.get("state", "已送出審核（未回報狀態）")}')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
