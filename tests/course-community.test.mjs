// 課程 LINE 社群的連結和密碼：加密後才進倉庫，伺服器上用 LINE 權杖解開。全部用假的權杖和假的連結。
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as crypto from 'node:crypto';
import {sealCourseCommunity} from '../scripts/seal-course-community.mjs';

const source = readFileSync('src/lib/course-community.ts', 'utf8');
const env = {};
const mod = {}; vm.runInNewContext(ts.transpile(source, {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020}), {exports: mod, require: () => crypto, Buffer, JSON, process: {env}});
const open = mod.openCourseCommunity, same = (a, b) => assert.deepEqual(JSON.parse(JSON.stringify(a)), b);

// 1) 封起來再解開：同一個權杖解得開（前後空白不影響），每次封出來的字串都不一樣
const info = {url: 'https://line.me/ti/g2/unit-test-ticket?utm_source=invitation', password: 'pw1234'};
const sealed = sealCourseCommunity(info.url, info.password, 'token-A');
assert.ok(/^v1\.[A-Za-z0-9_-]+$/.test(sealed) && !sealed.includes('unit-test') && !sealed.includes('pw1234'));
same(open('token-A', sealed), info); same(open('  token-A\n', sealed), info);
assert.notEqual(sealCourseCommunity(info.url, info.password, 'token-A'), sealed);

// 2) 權杖不對、沒有權杖、內容被改過、格式不對：一律回 null，不丟例外
assert.equal(open('token-B', sealed), null); assert.equal(open('', sealed), null); assert.equal(open('   ', sealed), null);
const flipped = sealed.slice(0, -2) + (sealed.endsWith('A') ? 'B' : 'A') + sealed.slice(-1);
assert.equal(open('token-A', flipped), null); assert.equal(open('token-A', 'v2.' + sealed.slice(3)), null);
for (const bad of ['', 'v1', 'v1.', 'v1.AAAA', 'hello']) assert.equal(open('token-A', bad), null);

// 3) 解開的內容不是 LINE 連結、或密碼有空白換行：不收。社群沒設密碼（空字串）是可以的
assert.equal(open('token-A', sealCourseCommunity('https://example.com/ti/g2/x', 'pw1234', 'token-A')), null);
assert.equal(open('token-A', sealCourseCommunity(info.url, 'pw 12\n34', 'token-A')), null);
same(open('token-A', sealCourseCommunity(info.url, '', 'token-A')), {url: info.url, password: ''});

// 4) 沒帶權杖時讀環境變數 LINE_CHANNEL_ACCESS_TOKEN；倉庫裡那一串用假的權杖解不開
assert.equal(open(), null); env.LINE_CHANNEL_ACCESS_TOKEN = 'token-A';
assert.equal(open(), null, '正式那一串不該被測試用的假權杖解開');
same(open(undefined, sealed), info);

// 5) 這個倉庫是公開的：檔案裡不能有連結或密碼的明文，只能有 v1. 開頭的那一串
assert.ok(!/line\.me\/ti\//.test(source) && /const SEALED = "v1\.[A-Za-z0-9_-]{60,}";/.test(source));
console.log('PASS course community: seal/open round trip, wrong or missing token, tampering, non-LINE content rejected, nothing readable in the repository');
