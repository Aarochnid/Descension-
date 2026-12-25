// Runs every scripts/*-test.cjs, several at a time (the suites only read src/, index.html and www/index.html, so they do not affect each other).
// Pass names to run some of them: node scripts/run-tests.cjs homer minos
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');

const root = path.resolve(__dirname, '..');
const pick = process.argv.slice(2);
const queue = fs.readdirSync(__dirname).filter(f => f.endsWith('-test.cjs') && (!pick.length || pick.includes(f.replace('-test.cjs', ''))));
if (!queue.length) { console.error('No matching test suites'); process.exit(1); }
// Long suites whose parts have nothing to do with each other run as several jobs (TEST_PART tells them which one), so no lane waits for a single one of them.
const PARTS = { goals: ['a', 'b', 'c'], synth: ['a', 'b'], 'npcs-fuzz': ['a', 'b', 'c'] };
const jobs = queue.flatMap(f => (PARTS[f.replace('-test.cjs', '')] || ['']).map(part => [f, part]));
// the slowest suites start first, so none of them is left running alone at the end
const SLOW = ['npcs-fuzz', 'argenti', 'goals', 'foes', 'synth', 'geryon', 'virgil', 'homer', 'story', 'malacoda', 'antaeus', 'midas'];
const rank = f => { const i = SLOW.indexOf(f.replace('-test.cjs', '')); return i < 0 ? SLOW.length : i; };
jobs.sort((a, b) => rank(a[0]) - rank(b[0]));

const total = queue.length, t0 = Date.now(), failed = [];   // counted in suites, whatever number of parts they have
const secs = t => ((Date.now() - t) / 1000).toFixed(1) + 's';
function next() {
  const job = jobs.shift();
  if (!job) return;
  const [f, part] = job;
  const t = Date.now();
  let out = '';
  const c = spawn(process.execPath, [path.join(__dirname, f)], { cwd: root, env: part ? { ...process.env, TEST_PART: part } : process.env });
  c.stdout.on('data', d => { out += d; });
  c.stderr.on('data', d => { out += d; });
  c.on('close', code => {
    console.log(`${code === 0 ? 'ok  ' : 'FAIL'} ${f}${part && ' ' + part} (${secs(t)})`);
    if (code !== 0) failed.push([f, out, part]);
    next();
  });
}
const lanes = +process.env.TEST_LANES || Math.max(1, Math.min(6, (os.cpus().length || 2) - 2));   // leave the computer usable
for (let i = 0; i < lanes; i++) next();
process.on('exit', code => {
  for (const [f, out, part] of failed) console.log(`\n--- ${f}${part && ' ' + part}\n${out.trim().split('\n').slice(-30).join('\n')}`);
  console.log(`\n${total - new Set(failed.map(q => q[0])).size} / ${total} suites passed in ${secs(t0)}`);
  if (failed.length && !code) process.exitCode = 1;
});
