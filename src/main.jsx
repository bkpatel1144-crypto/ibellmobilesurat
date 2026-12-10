import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { applyPrefs, loadLocalPrefs, getPref } from './lib/prefs';
import { applyTheme } from './lib/theme';
import { installTableSort } from './lib/tableSort';
import './styles/app.css';

// apply the saved look before the first paint (no flash); the signed-in user's prefs load later
applyPrefs(loadLocalPrefs());
installTableSort();
window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => applyTheme(getPref('theme')));

// Install as an app (PWA): keep the browser's install offer for our own 'Install' prompt
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  window.__msbInstall = e;
  window.dispatchEvent(new Event('msb-installable'));
});
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).catch(() => {}));
}

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
