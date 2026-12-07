export const languageInfo = {
  en: { name: 'English', direction: 'ltr', htmlLang: 'en' },
  fa: { name: 'فارسی', direction: 'rtl', htmlLang: 'fa' },
  prs: { name: 'دری', direction: 'rtl', htmlLang: 'fa-AF' },
  ru: { name: 'Русский', direction: 'ltr', htmlLang: 'ru' },
  es: { name: 'Español', direction: 'ltr', htmlLang: 'es' },
  de: { name: 'Deutsch', direction: 'ltr', htmlLang: 'de' },
  ar: { name: 'العربية', direction: 'rtl', htmlLang: 'ar' },
  pt: { name: 'Português', direction: 'ltr', htmlLang: 'pt' },
  fr: { name: 'Français', direction: 'ltr', htmlLang: 'fr' },
  zh: { name: '简体中文', direction: 'ltr', htmlLang: 'zh-CN' },
  hi: { name: 'हिन्दी', direction: 'ltr', htmlLang: 'hi' },
  it: { name: 'Italiano', direction: 'ltr', htmlLang: 'it' },
} as const;
export const languages = Object.keys(languageInfo) as (keyof typeof languageInfo)[];
export type Language = keyof typeof languageInfo;
