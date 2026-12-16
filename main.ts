// Log secret redactor: mask API keys, then emails, then card numbers,
// in that exact order, leaving every other byte untouched.
//
// One test per run: the only file in the input directory is the log, and
// the sanitized text goes to the same base name with a .out suffix in the
// output directory. Directories come from MAKEFUN_INPUT_DIR /
// MAKEFUN_OUTPUT_DIR when set (grade-local --driver process), else the
// grader's /input and /output mounts.
//
// Speed notes: the log is read and written as latin1, so each byte is one
// character and the round trip is exact for any UTF-8 input (every pattern
// is ASCII-only, and a byte >= 0x80 is a non-word character just as the
// decoded non-ASCII character is). Keys and cards are the brief's own
// replace passes. Emails use a scanner instead: the email pattern
// backtracks at every word character, which dominates the run, while the
// scanner below jumps from '@' to '@' and reproduces the pattern's
// leftmost, greedy match exactly (see scanEmails).

import { readdirSync, readFileSync, writeFileSync, mkdirSync, chmodSync } from 'node:fs';

// The brief's key and card patterns, with non-capturing/unrolled groups
// (same matches, marginally less regex bookkeeping). package.json declares
// this an ES module so Node skips its module-syntax reparse at startup.
const KEYS = /(?:sk|pk|mfk)_[A-Za-z0-9_-]{12,}/g;
const CARDS = /\b\d{4}[- ]?\d{4}[- ]?\d{4}[- ]?\d{4}\b/g;

// Character classes of the email pattern, as lookup tables by char code.
const LOCAL = new Uint8Array(256); // [A-Za-z0-9._%+-]
const DOMAIN = new Uint8Array(256); // [A-Za-z0-9.-]
const LETTER = new Uint8Array(256); // [A-Za-z]
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789._%+-') {
  LOCAL[c.charCodeAt(0)] = 1;
}
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789.-') {
  DOMAIN[c.charCodeAt(0)] = 1;
}
for (const c of 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz') {
  LETTER[c.charCodeAt(0)] = 1;
}

// Exactly text.replace(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g,
// '[EMAIL]'), in one left-to-right scan. For each '@', the only local part
// that can match is the maximal run of local characters ending just before
// it (clipped at where the previous match ended): a shorter local part
// would face the same domain, and a match starting earlier cannot cross
// this '@' or the character that broke the run. The domain is the maximal
// run of domain characters after the '@'; the pattern's greedy domain part
// backtracks to the rightmost dot in that run that has at least two
// letters after it (and at least one domain character before it), and the
// match ends after those letters. A failed '@' can be skipped outright:
// no match can use it, and none can start before it and end after it.
function scanEmails(text) {
  let parts = null;
  let resume = 0;
  let at = text.indexOf('@');
  while (at !== -1) {
    let start = at;
    while (start > resume && LOCAL[text.charCodeAt(start - 1)]) start--;
    if (at - start >= 1) {
      let domainEnd = at + 1;
      while (domainEnd < text.length && DOMAIN[text.charCodeAt(domainEnd)]) domainEnd++;
      let matchEnd = -1;
      for (let dot = domainEnd - 1; dot >= at + 2; dot--) {
        if (text.charCodeAt(dot) !== 46) continue; // '.'
        let tldEnd = dot + 1;
        while (tldEnd < domainEnd && LETTER[text.charCodeAt(tldEnd)]) tldEnd++;
        if (tldEnd - dot >= 3) {
          matchEnd = tldEnd;
          break;
        }
      }
      if (matchEnd !== -1) {
        if (parts === null) parts = [];
        parts.push(text.slice(resume, start), '[EMAIL]');
        resume = matchEnd;
        at = text.indexOf('@', resume);
        continue;
      }
    }
    at = text.indexOf('@', at + 1);
  }
  if (parts === null) return text;
  parts.push(text.slice(resume));
  return parts.join('');
}

const inputDir = process.env.MAKEFUN_INPUT_DIR || '/input';
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || '/output';

const name = readdirSync(inputDir).find((entry) => entry.endsWith('.in'));
if (name === undefined) throw new Error(`no .in file in ${inputDir}`);

let text = readFileSync(`${inputDir}/${name}`, 'latin1');
if (text.includes('sk_') || text.includes('pk_') || text.includes('mfk_')) {
  text = text.replace(KEYS, '[KEY]');
}
text = scanEmails(text);
text = text.replace(CARDS, '[CARD]');

const outPath = `${outputDir}/${name.slice(0, -3)}.out`;
try {
  writeFileSync(outPath, text, 'latin1');
} catch (error) {
  if (error.code !== 'ENOENT') throw error;
  mkdirSync(outputDir, { recursive: true });
  writeFileSync(outPath, text, 'latin1');
}
chmodSync(outPath, 0o644);
