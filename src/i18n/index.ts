import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import en from './en.json';
import fr from './fr.json';
import nl from './nl.json';
let saved = 'en';
try { saved = localStorage.getItem('lang') ?? 'en'; } catch { /* storage unavailable */ }
i18n.on('languageChanged', (lng) => {
  document.documentElement.lang = lng;
  try { localStorage.setItem('lang', lng); } catch { /* storage unavailable */ }
});
void i18n.use(initReactI18next).init({ lng: saved, fallbackLng: 'en', resources: { en: { translation: en }, fr: { translation: fr }, nl: { translation: nl } } });
