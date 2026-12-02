#!/usr/bin/env node
/**
 * Guard for Google AdSense ads.txt. Fails (exit 1) when ads.txt would not be served correctly.
 *
 *   node scripts/check-ads-txt.mjs                       # repo checks (runs in Amplify build)
 *   node scripts/check-ads-txt.mjs --live https://mcefee-temp.com   # also fetch the live file
 *
 * See .cursor/rules/google_adsense_compliance.mdc
 */
import { readFileSync, existsSync } from 'node:fs';

const PUB_LINE = /^google\.com,\s*pub-\d+,\s*DIRECT,\s*f08c47fec0942fa0\s*$/m;
const errors = [];

if (!existsSync('public/ads.txt')) {
  errors.push('public/ads.txt is missing');
} else {
  const body = readFileSync('public/ads.txt', 'utf8');
  if (!PUB_LINE.test(body)) errors.push('public/ads.txt has no "google.com, pub-NUMERIC, DIRECT, f08c47fec0942fa0" line');
  if (/[^\x00-\x7f]/.test(body)) errors.push('public/ads.txt has non-ASCII characters (Amplify serves it without a charset)');
}

const mw = readFileSync('src/middleware.ts', 'utf8');
const matcherSkipsTxt = /\|txt\|/.test(mw);
const publicHasAds = mw.includes("'/ads.txt'");
if (!matcherSkipsTxt && !publicHasAds) {
  errors.push("src/middleware.ts runs Clerk on /ads.txt: add txt to the matcher's skipped extensions or '/ads.txt' to the public routes");
}

const liveIdx = process.argv.indexOf('--live');
if (liveIdx !== -1) {
  const base = (process.argv[liveIdx + 1] || '').replace(/\/$/, '');
  try {
    const res = await fetch(`${base}/ads.txt`, { redirect: 'follow', headers: { 'user-agent': 'ads-txt-check' } });
    const text = await res.text();
    const ct = res.headers.get('content-type') || '';
    console.log(`${base}/ads.txt -> ${res.status} ${res.url} (${ct})`);
    if (res.status !== 200) errors.push(`live ads.txt returned HTTP ${res.status}`);
    if (!ct.startsWith('text/plain')) errors.push(`live ads.txt content-type is "${ct}", expected text/plain`);
    if (!PUB_LINE.test(text)) errors.push('live ads.txt does not contain the publisher line (sign-in page or HTML served?)');
  } catch (e) {
    errors.push(`live fetch failed: ${e.message}`);
  }
}

if (errors.length) {
  console.error('ads.txt check FAILED:\n - ' + errors.join('\n - '));
  process.exit(1);
}
console.log('ads.txt check passed');
