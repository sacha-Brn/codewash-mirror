import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
// Police VT323 livrée avec le jeu (avant : Google Fonts, requête externe bloquante au démarrage
// et police absente hors ligne dans l'application Electron).
import '@fontsource/vt323';
import './index.css';
import { appLogCollector, installLogCollector } from './bugReport/logCollector';
import { startLoadingScreen } from './loading/loadingScreen';
import { I18nProvider } from './i18n/I18nProvider';

// Les erreurs et avertissements sont mémorisés pour être joints aux rapports de bug.
installLogCollector(appLogCollector);

const root = document.getElementById('root');

ReactDOM.createRoot(root).render(
  <React.StrictMode>
    <I18nProvider>
      <App />
    </I18nProvider>
  </React.StrictMode>,
);

// L'écran de chargement de index.html reste affiché jusqu'à ce que le menu soit complet.
startLoadingScreen({ screen: document.querySelector('[data-loading-screen]'), root });
