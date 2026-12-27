// Run from the repository root with: node scripts/trace-check.mjs
// Read-only sanity check of the Git index. Never pushes or prints file contents.
import { execFileSync } from 'node:child_process';

function check() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  const files = new Set(git('ls-files', '--cached', '-z').split('\0').filter(Boolean));
  const has = (base) => ['js', 'jsx', 'ts', 'tsx'].some(ext => files.has(base + '.' + ext));
  const app = has('src/app/page') ? 'src/app' : 'app';
  const issues = [];
  if (!files.has('package.json')) issues.push('Λείπει το package.json');
  else {
    const pkg = JSON.parse(git('show', ':package.json').replace(/^\uFEFF/, ''));
    if (!pkg.dependencies?.next && !pkg.devDependencies?.next) issues.push('Λείπει το Next.js');
  }
  for (const path of ['page', 'layout', 'api/case/route', 'api/me/route', 'api/count/route']) {
    if (!has(app + '/' + path)) issues.push('Έλεγξε το ' + app + '/' + path);
  }
  const risky = /(^|\/)(?:\.env(?:\..*)?|TRACE-Access\.txt|.*\.(?:pem|key)|(?:node_modules|\.next|\.netlify)\/.*)$/i;
  for (const file of files) {
    if (risky.test(file)) issues.push('Έλεγξε πριν το push: ' + JSON.stringify(file));
  }
  if (issues.length) {
    console.error(issues.join('\n'));
    process.exitCode = 1;
  } else console.log('TRACE · Βρέθηκαν τα βασικά αρχεία. Έλεγξε χωριστά τις υποθέσεις και τα απόρρητα στοιχεία.');
}

try { check(); }
catch {
  console.error('Έλεγξε ότι βρίσκεσαι στη ρίζα του Git repo και ότι το package.json είναι έγκυρο.');
  process.exitCode = 2;
}
