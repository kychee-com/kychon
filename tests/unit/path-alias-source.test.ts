import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = join(import.meta.dirname, '../..');
const aliasRoute = readFileSync(join(root, 'src/pages/[...alias].astro'), 'utf8');
const middleware = readFileSync(join(root, 'src/middleware.ts'), 'utf8');
const ssrApi = readFileSync(join(root, 'src/lib/ssr-api.ts'), 'utf8');

/** The route's frontmatter: the code that runs per request. */
const frontmatter = aliasRoute.split('---')[1] ?? '';

describe('unknown-path route', () => {
  it('renders per request', () => {
    expect(aliasRoute).toContain('export const prerender = false');
  });

  it('makes no API call: it imports nothing and reads no aliases', () => {
    expect(frontmatter).not.toMatch(/^\s*import\s/m);
    expect(frontmatter).not.toContain('ssrConfig');
    expect(frontmatter).not.toContain('Astro.redirect');
    expect(frontmatter).not.toContain('fetch(');
  });

  it('serves a noindex 404', () => {
    expect(aliasRoute).toContain('Astro.response.status = 404');
    expect(aliasRoute).toContain('name="robots" content="noindex"');
  });
});

describe('source-path alias resolution', () => {
  it('lives in the middleware, which reads public site_config and redirects permanently', () => {
    expect(middleware).toContain("key: 'path_aliases'");
    expect(middleware).toContain('resolveRequestAlias');
    expect(middleware).toContain('context.redirect(target, 301)');
  });

  it('ssr-api exposes the per-request config reader', () => {
    expect(ssrApi).toContain('export async function ssrConfigLookup');
    expect(ssrApi).toContain("'config.get'");
  });
});
