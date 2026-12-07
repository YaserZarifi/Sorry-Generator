import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import { languages, languageInfo } from './src/languages';

const siteRoot = 'https://yaserzarifi.github.io/Sorry-Generator/';
const root = resolve(process.cwd());

function localizedSeoPages(): Plugin {
  return {
    name: 'localized-seo-pages',
    apply: 'build',
    async closeBundle() {
      const output = resolve(root, 'dist');
      const baseHtml = await readFile(resolve(output, 'index.html'), 'utf8');
      const locales = await Promise.all(languages.map(async (code) => ({
        code,
        info: languageInfo[code],
        ui: JSON.parse(await readFile(resolve(root, `src/i18n/${code}.json`), 'utf8')),
      })));
      const hreflang = (code: typeof languages[number]) => languageInfo[code].htmlLang;
      const alternates = locales.map(({ code }) => `<link rel="alternate" hreflang="${hreflang(code)}" href="${siteRoot}${code}/" />`).join('\n    ');
      const xDefault = `<link rel="alternate" hreflang="x-default" href="${siteRoot}" />`;
      const buildPage = (code: string, html: string, ui: Record<string, any>, lang: string, dir: string) => {
        const url = `${siteRoot}${code === 'root' ? '' : `${code}/`}`;
        let page = html.replace(/<html lang="[^"]*" dir="[^"]*">/, `<html lang="${lang}" dir="${dir}">`);
        page = page.replace(/<title>[^<]*<\/title>/, `<title>${ui.seoTitle ?? ui.title}</title>`);
        page = page.replace(/(<h1 id="seo-title">)[^<]*(<\/h1>)/, `$1${ui.headline}$2`);
        page = page.replace(/(<p id="seo-description">)[^<]*(<\/p>)/, `$1${ui.intro}$2`);
        page = page.replace(/<meta name="description" content="[^"]*"\s*\/>/, `<meta name="description" content="${ui.description}" />`);
        page = page.replace(/<link rel="canonical" href="[^"]*"\s*\/>/, `<link rel="canonical" href="${url}" />`);
        page = page.replace(/<meta property="og:title" content="[^"]*"\s*\/>/, `<meta property="og:title" content="${ui.seoTitle ?? ui.title}" />`);
        page = page.replace(/<meta property="og:description" content="[^"]*"\s*\/>/, `<meta property="og:description" content="${ui.description}" />`);
        page = page.replace(/<meta property="og:url" content="[^"]*"\s*\/>/, `<meta property="og:url" content="${url}" />`);
        page = page.replace(/<meta property="og:locale"[^>]*\/>\s*/g, '');
        page = page.replace(/<meta name="twitter:title" content="[^"]*"\s*\/>/, `<meta name="twitter:title" content="${ui.seoTitle ?? ui.title}" />`);
        page = page.replace(/<meta name="twitter:description" content="[^"]*"\s*\/>/, `<meta name="twitter:description" content="${ui.description}" />`);
        const appSchema = JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebApplication', name: ui.title, description: ui.description, applicationCategory: 'UtilitiesApplication', operatingSystem: 'Any', inLanguage: lang, isAccessibleForFree: true, url });
        page = page.replace(/<meta property="og:image:alt"[^>]*\/>/, `<meta property="og:image:alt" content="${ui.title}. ${ui.description}" />`);
        page = page.replace(/<meta name="twitter:image:alt"[^>]*\/>/, `<meta name="twitter:image:alt" content="${ui.title}. ${ui.description}" />`);
        const localizedTags = `<meta property="og:locale" content="${lang.replace('-', '_')}" />\n    ${alternates}\n    ${xDefault}\n    <script type="application/ld+json">${appSchema}</script>`;
        return page.replace('</head>', `    ${localizedTags}\n  </head>`);
      };
      const rootUi = locales.find(({ code }) => code === 'en')!.ui;
      await writeFile(resolve(output, 'index.html'), buildPage('root', baseHtml, rootUi, 'en', 'ltr'));
      for (const { code, info, ui } of locales) {
        const directory = resolve(output, code);
        await mkdir(directory, { recursive: true });
        await writeFile(resolve(directory, 'index.html'), buildPage(code, baseHtml, ui, info.htmlLang, info.direction));
      }
      const sitemapEntries = [
        { code: 'root', url: siteRoot },
        ...locales.map(({ code }) => ({ code, url: `${siteRoot}${code}/` })),
      ].map(({ code, url }) => {
        const languageLinks = [...locales.map(({ code: language }) => `<xhtml:link rel="alternate" hreflang="${hreflang(language)}" href="${siteRoot}${language}/" />`), `<xhtml:link rel="alternate" hreflang="x-default" href="${siteRoot}" />`].join('');
        return `<url><loc>${url}</loc>${languageLinks}</url>`;
      }).join('');
      await writeFile(resolve(output, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${sitemapEntries}</urlset>`);
      await writeFile(resolve(output, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${siteRoot}sitemap.xml\n`);
    },
  };
}

export default defineConfig({ base: '/Sorry-Generator/', plugins: [localizedSeoPages()] });
