import './style.css';
import { loadContent, loadUi } from './config';
import { lateness, styles, type Lateness, type StyleId } from './constants';
import { languageInfo, languages, type Language } from './languages';
import { generateApology, type PickMemory } from './generator';

type Dictionary = Record<string, any>;
const app = document.querySelector<HTMLDivElement>('#app')!;
const pageBase = import.meta.env.BASE_URL;
const locales: Record<Language, { ui: Dictionary; content: Dictionary }> = {} as any;
let language: Language = 'en';
let dictionary: Dictionary;
let content: Dictionary;
let selectedStyle: StyleId = 'knight';
let selectedLate: Lateness = 'week';
let previousPicks: PickMemory = {};
let generatedText = '';
let toastTimer = 0;

const supported = (value: string | null): value is Language => Boolean(value && (languages as readonly string[]).includes(value));
function routeLanguage(): Language | null {
  const basePath = pageBase.replace(/\/$/, '');
  const path = location.pathname.startsWith(basePath) ? location.pathname.slice(basePath.length) : location.pathname.slice(1);
  const segment = path.split('/')[0];
  return supported(segment) ? segment : null;
}
function chooseLanguage(): Language {
  const route = routeLanguage();
  if (route) return route;
  const saved = localStorage.getItem('sorry-language');
  if (supported(saved)) return saved;
  const browser = navigator.languages?.map((item) => item.toLowerCase().split('-')[0]) ?? [];
  return (browser.find((item): item is Language => supported(item)) ?? 'en');
}

async function loadLocale(next: Language, updateRoute = true): Promise<void> {
  const currentName = app.querySelector<HTMLInputElement>('#recipient')?.value;
  const currentMessage = app.querySelector<HTMLTextAreaElement>('#message')?.value;
  language = next;
  if (!locales[next]) {
    const [uiModule, contentModule] = await Promise.all([loadUi(next), loadContent(next)]);
    locales[next] = { ui: uiModule.default, content: contentModule.default };
  }
  dictionary = locales[next].ui;
  content = locales[next].content;
  localStorage.setItem('sorry-language', next);
  document.documentElement.lang = languageInfo[next].htmlLang;
  document.documentElement.dir = languageInfo[next].direction;
  document.title = dictionary.seoTitle ?? dictionary.title;
  setMeta('description', dictionary.description);
  setMeta('og:title', dictionary.seoTitle ?? dictionary.title, true);
  setMeta('og:description', dictionary.description, true);
  setMeta('og:locale', languageInfo[next].htmlLang.replace('-', '_'), true);
  const canonical = `${location.origin}${pageBase}${next}/`;
  setLink('canonical', canonical);
  if (updateRoute) history.replaceState({}, '', canonical.replace(location.origin, ''));
  render();
  if (currentName !== undefined) app.querySelector<HTMLInputElement>('#recipient')!.value = currentName;
  if (currentMessage !== undefined) app.querySelector<HTMLTextAreaElement>('#message')!.value = currentMessage;
  if (generatedText) createApology();
}

function setMeta(key: string, value: string, property = false): void {
  const selector = property ? `meta[property="${key}"]` : `meta[name="${key}"]`;
  let tag = document.head.querySelector<HTMLMetaElement>(selector);
  if (!tag) { tag = document.createElement('meta'); (property ? tag.setAttribute('property', key) : tag.setAttribute('name', key)); document.head.append(tag); }
  tag.content = value;
}
function setLink(rel: string, href: string): void {
  let tag = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`);
  if (!tag) { tag = document.createElement('link'); tag.rel = rel; document.head.append(tag); }
  tag.href = href;
}
function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
}
function t(key: string): string { return dictionary[key] ?? key; }

function render(): void {
  const langOptions = languages.map((code) => `<option value="${code}" ${code === language ? 'selected' : ''}>${languageInfo[code].name}</option>`).join('');
  const currentStyleData = content.styles?.[selectedStyle] ?? content[selectedStyle];
  const styleOptions = styles.map((id) => {
    const meta = content.styles?.[id] ?? content[id];
    return `<label class="persona ${id} ${selectedStyle === id ? 'is-selected' : ''}"><input type="radio" name="style" value="${id}" aria-label="${escapeHtml(dictionary.styles[id])}" ${selectedStyle === id ? 'checked' : ''}><span class="persona-emoji" aria-hidden="true">${meta.emoji}</span><span class="persona-name">${escapeHtml(dictionary.styles[id])}</span><span class="persona-check" aria-hidden="true">✓</span></label>`;
  }).join('');
  const lateOptions = lateness.map((id) => `<button type="button" class="late-choice ${selectedLate === id ? 'is-selected' : ''}" data-late="${id}" aria-pressed="${selectedLate === id}">${escapeHtml(t(id))}</button>`).join('');
  const activeTheme = document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  app.innerHTML = `
    <header class="topbar"><a class="brand" href="${pageBase}" aria-label="${escapeHtml(t('title'))} home"><span class="brand-mark" aria-hidden="true">✳</span><span>${escapeHtml(t('title'))}</span></a><div class="header-actions"><label class="sr-only" for="language">${escapeHtml(t('langLabel'))}</label><select id="language" class="language-select" aria-label="${escapeHtml(t('langLabel'))}">${langOptions}</select><button class="theme-toggle" type="button" aria-label="${escapeHtml(activeTheme === 'dark' ? t('themeLight') : t('themeDark'))}" title="${escapeHtml(activeTheme === 'dark' ? t('themeLight') : t('themeDark'))}"><span aria-hidden="true">${activeTheme === 'dark' ? '☀' : '☾'}</span></button></div></header>
    <main class="page-shell"><section class="hero" aria-labelledby="page-title"><p class="eyebrow"><span class="eyebrow-dot"></span>${escapeHtml(t('eyebrow'))}</p><h1 id="page-title">${escapeHtml(t('headline'))}</h1><p class="hero-copy">${escapeHtml(t('intro'))}</p><div class="hero-doodle" aria-hidden="true">✉</div></section>
    <div class="workspace"><section class="composer panel" aria-label="${escapeHtml(t('title'))}"><div class="section-heading"><span class="step-number">01</span><span>${escapeHtml(t('styleLabel'))}</span></div><div class="personas" role="radiogroup" aria-label="${escapeHtml(t('styleLabel'))}">${styleOptions}</div>
    <form id="apology-form"><label class="field-label" for="recipient">${escapeHtml(t('nameLabel'))}</label><input id="recipient" name="recipient" maxlength="50" autocomplete="off" placeholder="${escapeHtml(t('namePlaceholder'))}">
    <label class="field-label message-label" for="message">${escapeHtml(t('messageLabel'))}</label><textarea id="message" name="message" maxlength="1200" rows="4" placeholder="${escapeHtml(t('messagePlaceholder'))}"></textarea>
    <div class="section-heading lateness-heading"><span class="step-number">02</span><span>${escapeHtml(t('latenessLabel'))}</span></div><div class="late-grid" role="group" aria-label="${escapeHtml(t('latenessLabel'))}">${lateOptions}</div><button class="generate-button" type="submit"><span>${escapeHtml(t('generate'))}</span><span class="button-arrow" aria-hidden="true">↗</span></button></form></section>
    <section class="result-column" aria-label="${escapeHtml(t('resultLabel'))}"><div class="result-topline"><span class="result-kicker"><span class="status-dot"></span>${escapeHtml(t('dateLine'))}</span></div><article class="result-card ${selectedStyle}" style="--style-accent:${currentStyleData.accent}" aria-live="polite" aria-atomic="true"><div class="card-top"><span class="card-emoji" aria-hidden="true">${currentStyleData.emoji}</span><span class="card-persona">${escapeHtml(dictionary.styles[selectedStyle])}</span><span class="card-stamp">${escapeHtml(t('dateLine'))}</span></div><div class="card-rule"><span></span>✳<span></span></div><p dir="auto" class="result-text ${generatedText ? 'has-result' : 'is-empty'}">${generatedText ? escapeHtml(generatedText) : escapeHtml(t('intro'))}</p><div class="card-bottom"><span>✳</span><span>${escapeHtml(t('resultLabel'))}</span><span>✳</span></div></article><div class="result-actions"><button type="button" class="action-button primary-action" data-action="copy" ${generatedText ? '' : 'disabled'}><span aria-hidden="true">▣</span>${escapeHtml(t('copy'))}</button><button type="button" class="action-button" data-action="share" ${generatedText ? '' : 'disabled'}><span aria-hidden="true">↗</span>${escapeHtml(t('share'))}</button><button type="button" class="action-button" data-action="regenerate" ${generatedText ? '' : 'disabled'}><span aria-hidden="true">⟳</span>${escapeHtml(t('regenerate'))}</button></div><button type="button" class="another-style" data-action="another">${escapeHtml(t('anotherStyle'))}<span aria-hidden="true">↗</span></button><div class="toast" role="status" aria-live="polite"></div></section></div></main>
    <footer class="site-footer"><span>${escapeHtml(t('footer'))}</span><a href="https://github.com/YaserZarifi/Sorry-Generator" target="_blank" rel="noreferrer">${escapeHtml(t('github'))}<span aria-hidden="true">↗</span></a></footer>`;
  bindEvents();
}

function showToast(message: string): void {
  const toast = app.querySelector<HTMLElement>('.toast');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove('visible'), 2600);
}
function updateCard(): void {
  const styleData = content.styles?.[selectedStyle] ?? content[selectedStyle];
  const card = app.querySelector<HTMLElement>('.result-card');
  if (card) { card.className = `result-card ${selectedStyle} card-enter`; card.style.setProperty('--style-accent', styleData.accent); }
  const emoji = app.querySelector<HTMLElement>('.card-emoji');
  if (emoji) emoji.textContent = styleData.emoji;
  const persona = app.querySelector<HTMLElement>('.card-persona');
  if (persona) persona.textContent = dictionary.styles[selectedStyle];
  const result = app.querySelector<HTMLElement>('.result-text');
  if (result) { result.textContent = generatedText || t('intro'); result.classList.toggle('has-result', Boolean(generatedText)); result.classList.toggle('is-empty', !generatedText); }
}
function createApology(): void {
  const name = app.querySelector<HTMLInputElement>('#recipient')?.value.trim() ?? '';
  const message = app.querySelector<HTMLTextAreaElement>('#message')?.value ?? '';
  const generated = generateApology(content, { name, fallbackName: t('emptyName'), message, level: selectedLate, style: selectedStyle, direction: languageInfo[language].direction }, previousPicks);
  generatedText = generated.text;
  previousPicks = generated.picks;
  updateCard();
  app.querySelectorAll<HTMLButtonElement>('.result-actions button').forEach((button) => { button.disabled = false; });
}
async function copyText(): Promise<void> {
  if (!generatedText) { showToast(t('needGenerate')); return; }
  try {
    await navigator.clipboard.writeText(generatedText);
    showToast(t('copied'));
  } catch {
    const input = document.createElement('textarea'); input.value = generatedText; input.style.position = 'fixed'; input.style.opacity = '0'; document.body.append(input); input.select();
    const copied = document.execCommand('copy'); input.remove(); showToast(copied ? t('copied') : t('copyFail'));
  }
}
function bindEvents(): void {
  app.querySelector<HTMLSelectElement>('#language')?.addEventListener('change', (event) => void loadLocale((event.target as HTMLSelectElement).value as Language));
  app.querySelector<HTMLFormElement>('#apology-form')?.addEventListener('submit', (event) => { event.preventDefault(); createApology(); });
  app.querySelectorAll<HTMLInputElement>('input[name="style"]').forEach((radio) => radio.addEventListener('change', () => {
    selectedStyle = radio.value as StyleId;
    app.querySelectorAll('.persona').forEach((item) => item.classList.toggle('is-selected', item.querySelector('input') === radio));
    if (generatedText) createApology(); else updateCard();
  }));
  app.querySelectorAll<HTMLButtonElement>('[data-late]').forEach((button) => button.addEventListener('click', () => {
    selectedLate = button.dataset.late as Lateness;
    app.querySelectorAll<HTMLButtonElement>('[data-late]').forEach((item) => { const active = item === button; item.classList.toggle('is-selected', active); item.setAttribute('aria-pressed', String(active)); });
  }));
  app.querySelector<HTMLButtonElement>('.theme-toggle')?.addEventListener('click', () => {
    const current = document.documentElement.dataset.theme ?? (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
    const next = current === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = next;
    localStorage.setItem('sorry-theme', next);
    const button = app.querySelector<HTMLButtonElement>('.theme-toggle')!;
    button.setAttribute('aria-label', next === 'dark' ? t('themeLight') : t('themeDark'));
    button.title = next === 'dark' ? t('themeLight') : t('themeDark');
    button.querySelector('span')!.textContent = next === 'dark' ? '☀' : '☾';
  });
  app.querySelector<HTMLButtonElement>('[data-action="copy"]')?.addEventListener('click', () => void copyText());
  app.querySelector<HTMLButtonElement>('[data-action="share"]')?.addEventListener('click', async () => {
    if (!generatedText) { showToast(t('needGenerate')); return; }
    if (navigator.share) {
      try { await navigator.share({ title: t('shareTitle'), text: generatedText, url: location.href }); }
      catch (error) { if ((error as DOMException).name !== 'AbortError') showToast(t('copyFail')); }
    } else await copyText();
  });
  app.querySelector<HTMLButtonElement>('[data-action="regenerate"]')?.addEventListener('click', createApology);
  app.querySelector<HTMLButtonElement>('[data-action="another"]')?.addEventListener('click', () => {
    const index = styles.indexOf(selectedStyle); selectedStyle = styles[(index + 1) % styles.length];
    app.querySelectorAll<HTMLInputElement>('input[name="style"]').forEach((radio) => {
      const active = radio.value === selectedStyle;
      radio.checked = active;
      radio.closest('.persona')?.classList.toggle('is-selected', active);
    });
    if (generatedText) createApology(); else updateCard();
  });
}

const savedTheme = localStorage.getItem('sorry-theme');
if (savedTheme === 'light' || savedTheme === 'dark') document.documentElement.dataset.theme = savedTheme;
void loadLocale(chooseLanguage(), !routeLanguage());
