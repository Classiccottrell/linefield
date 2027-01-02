// Local changes and pull requests share the fast path. Run the full
// published-artifact checks before release, even on a clean checkout.
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { affected, select } from './targets.mjs';

function changes() {
  const git = (...args) => execFileSync('git', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] });
  try {
    const base = process.env.LF_QA_BASE || git('merge-base', 'HEAD', 'origin/main').trim();
    if (!/^[0-9a-f]{40}$/.test(base)) throw new Error('expected a full base SHA');
    return (git('diff', '--no-renames', '--name-only', '-z', base, '--') +
      git('ls-files', '--others', '--exclude-standard', '-z')).split('\0').filter(Boolean);
  } catch (error) {
    console.warn('Checking every drawing. Cannot read the base revision.', error.message);
    return null;
  }
}

const { scripts } = JSON.parse(readFileSync('package.json', 'utf8'));
const slugs = JSON.parse(readFileSync('pieces.json', 'utf8')).map(p => p.slug);
const args = process.argv.slice(2);
const install = args[0] === '--install-browser';
if (install) args.shift();
const release = args[0] === '--release';
const broad = release || args[0] === '--all';
if (broad && args.length > 1) throw new Error('A collection run cannot be limited to individual drawings.');
const { drawings, gallery, wake } = !broad && args.length
  ? { drawings: select(slugs, args) }
  : affected(broad ? null : changes(), slugs);

function run(name, ...extra) {
  if (!scripts[name]) throw new Error('Missing check: ' + name);
  execFileSync('npm', ['run', name, ...(extra.length ? ['--', ...extra] : [])], { stdio: 'inherit' });
}

console.log(`${release ? 'Release' : 'Quick'} QA · ${drawings.length}/${slugs.length} drawings` +
  (gallery ? ' · gallery' : '') + (wake ? ' · Wake' : ''));
for (const name of ['test-tools', 'verify', 'test-current', 'test-drawings', 'collection-check']) run(name);
if (!drawings.length && !gallery && !wake) {
  console.log('No browser changes. Use --all to exercise every drawing.');
  process.exit(0);
}
if (install) execFileSync('npx', ['playwright', 'install', '--with-deps', 'chromium'], { stdio: 'inherit' });

// Leave an unrestricted run unrestricted. This also catches stray files
// on disk that are absent from pieces.json.
const subset = drawings.length === slugs.length ? [] : drawings;
if (gallery) {
  run('test-gallery');
  if (scripts['test-layout']) run('test-layout');
}
if (wake && scripts['test-wake']) run('test-wake');
if (drawings.length) {
  execFileSync(process.execPath, ['tools/test-presets.mjs', 'relay', ...subset], { stdio: 'inherit' });
  if (scripts['test-atmospheres']) run('test-atmospheres', ...subset);
  run('test-source', ...subset);
  run('test-position', ...subset);
  run('test-bake-fresh', '--check-committed', ...subset);
  if (release) run('test-baked');
}
if (drawings.length) run('test-interactions', ...subset);
else if (wake) run('test-interactions', '--wake');
if (drawings.length) run('audit-controls', ...(release ? [] : ['--quick']), ...subset);
