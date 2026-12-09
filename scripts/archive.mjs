// Snapshot the current site into public/past-events/<year>/ as static HTML,
// the same way earlier years are archived.
//
//   npm run archive            # year taken from SITE.year in src/lib/site.ts
//   npm run archive -- 2026    # or give the year explicitly
//
// Run this once the event is over and the site is final, BEFORE you start
// editing the site for the next year. Then add the year to
// src/pages/about/past-events.astro (website: '/past-events/<year>/').
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname;
const siteTs = readFileSync(join(root, 'src/lib/site.ts'), 'utf8');
const year = process.argv[2] ?? siteTs.match(/year:\s*'(\d{4})'/)?.[1];
if (!/^\d{4}$/.test(year ?? '')) {
  console.error('Could not determine the year. Usage: npm run archive -- 2026');
  process.exit(1);
}

const dest = join(root, 'public/past-events', year);
if (existsSync(dest)) {
  console.error(`${dest} already exists. Delete it first if you mean to re-archive ${year}.`);
  process.exit(1);
}

const out = mkdtempSync(join(tmpdir(), `ml4h-archive-${year}-`));
console.log(`Building ${year} snapshot with base /past-events/${year}/ ...`);
execFileSync('npx', ['astro', 'build', '--outDir', out], {
  cwd: root,
  stdio: 'inherit',
  env: { ...process.env, ARCHIVE_BASE: `/past-events/${year}/`, PUBLIC_ARCHIVE: 'true' },
});

// The build copies all of public/, including the older archives and the
// custom-domain file; neither belongs inside the snapshot.
rmSync(join(out, 'past-events'), { recursive: true, force: true });
rmSync(join(out, 'CNAME'), { force: true });

cpSync(out, dest, { recursive: true });
rmSync(out, { recursive: true, force: true });
console.log(`Archived to public/past-events/${year}/`);
