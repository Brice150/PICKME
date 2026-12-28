#!/usr/bin/env node
// Lance uniquement les tests front concernés par un changement, jamais la
// suite complète.
//
// Fichiers changés = diff entre la base et HEAD, plus, en local, les
// modifications non commitées et les fichiers non suivis.
// Specs ciblées = specs changées + specs qui importent, directement ou de
// proche en proche, un fichier changé (imports relatifs, `import()` compris).
// Un .html ou .css de composant compte comme son .ts voisin.
//
// Base : 1er argument, sinon $TEST_BASE, sinon merge-base avec origin/main.
// Options : --list (affiche les specs sans les lancer).
// Tout argument commençant par -- autre que --list est transmis à `ng test`.
//
// La couverture est désactivée : ses seuils portent sur toute l'application
// et ne peuvent pas être tenus par un sous-ensemble de tests.

import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const listOnly = args.includes('--list');
const passThrough = args.filter((a) => a.startsWith('--') && a !== '--list');
const positional = args.filter((a) => !a.startsWith('--'));

const git = (...a) =>
  execFileSync('git', a, { cwd: root, encoding: 'utf8' }).trim();
const lines = (s) => s.split('\n').filter(Boolean);
const posix = (path) => path.replaceAll('\\', '/');

function baseRef() {
  const explicit = positional[0] ?? process.env.TEST_BASE;
  if (explicit) return explicit;
  for (const ref of ['origin/main', 'main']) {
    try {
      return git('merge-base', 'HEAD', ref);
    } catch {
      /* ref absente : on essaie la suivante */
    }
  }
  return 'HEAD';
}

const base = baseRef();
const changed = new Set([
  ...lines(git('diff', '--name-only', base, 'HEAD')),
  ...(process.env.CI
    ? []
    : [
        ...lines(git('diff', '--name-only', 'HEAD')),
        ...lines(git('ls-files', '--others', '--exclude-standard')),
      ]),
]);

// Graphe des imports de src/ (fichiers .ts uniquement).
function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (p.endsWith('.ts')) out.push(posix(relative(root, p)));
  }
  return out;
}

const files = walk(join(root, 'src'));
const importRe =
  /(?:import|export)\s[^'"]*?from\s*['"](\.[^'"]+)['"]|import\s*\(\s*['"](\.[^'"]+)['"]\s*\)|import\s+['"](\.[^'"]+)['"]/g;

function resolveImport(from, spec) {
  const p = posix(relative(root, resolve(root, dirname(from), spec)));
  for (const c of [p, `${p}.ts`, `${p}/index.ts`]) {
    if (c.endsWith('.ts') && existsSync(join(root, c))) return c;
  }
  return null;
}

const importers = new Map(); // fichier -> fichiers qui l'importent
for (const f of files) {
  const src = readFileSync(join(root, f), 'utf8');
  for (const m of src.matchAll(importRe)) {
    const target = resolveImport(f, m[1] ?? m[2] ?? m[3]);
    if (!target) continue;
    if (!importers.has(target)) importers.set(target, new Set());
    importers.get(target).add(f);
  }
}

// Points de départ : .ts changés, et .ts voisin d'un .html/.css changé.
const seeds = new Set();
for (const f of changed) {
  if (!f.startsWith('src/')) continue;
  const ts = f.replace(/\.(html|css|scss)$/, '.ts');
  if (ts.endsWith('.ts') && existsSync(join(root, ts))) seeds.add(ts);
}

const seen = new Set(seeds);
const queue = [...seeds];
while (queue.length) {
  for (const dep of importers.get(queue.pop()) ?? []) {
    if (!seen.has(dep)) {
      seen.add(dep);
      queue.push(dep);
    }
  }
}

// Une spec sans import de son sujet (rare) est rattrapée par son nom.
for (const f of [...seen]) {
  const spec = f.replace(/\.ts$/, '.spec.ts');
  if (!f.endsWith('.spec.ts') && existsSync(join(root, spec))) seen.add(spec);
}

const specs = [...seen].filter((f) => f.endsWith('.spec.ts')).sort();

console.log(`Base : ${base}`);
console.log(`Fichiers changés : ${changed.size}`);
console.log(
  `Specs ciblées : ${specs.length} / ${files.filter((f) => f.endsWith('.spec.ts')).length}`,
);
for (const s of specs) console.log(`  ${s}`);

if (listOnly) process.exit(0);
if (specs.length === 0) {
  console.log('Aucun test front concerné.');
  process.exit(0);
}

const result = spawnSync(
  process.execPath,
  [
    join(root, 'node_modules/@angular/cli/bin/ng.js'),
    'test',
    '--watch=false',
    '--coverage=false',
    ...specs.map((s) => `--include=${s}`),
    ...passThrough,
  ],
  { cwd: root, stdio: 'inherit' },
);
process.exit(result.status ?? 1);
