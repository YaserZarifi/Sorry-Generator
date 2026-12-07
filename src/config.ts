import type { Language } from './languages';
export { languages, languageInfo } from './languages';
export type { Language } from './languages';
type LocaleModule = { default: Record<string, any> };
const uiFiles = import.meta.glob<LocaleModule>('./i18n/*.json');
const contentFiles = import.meta.glob<LocaleModule>('./content/*.json');
export const loadUi = (language: Language) => uiFiles[`./i18n/${language}.json`]();
export const loadContent = (language: Language) => contentFiles[`./content/${language}.json`]();
