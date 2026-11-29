import React, { useState } from 'react';
import { Check, Languages } from 'lucide-react';
import { useTranslation } from '../../i18n/useTranslation';

// Bouton du menu principal et liste des langues (mission Translation, DEBT-25).
// La liste vient des fichiers de src/i18n/locales/ : une nouvelle langue y apparaît toute seule.
const LanguageMenu = ({ style, onOpen = () => {}, onSelect = () => {} }) => {
  const { t, language, languages, setLanguage } = useTranslation();
  const [isOpen, setIsOpen] = useState(false);

  const toggle = () => {
    if (!isOpen) onOpen();
    setIsOpen(!isOpen);
  };

  const choose = (code) => {
    setLanguage(code);
    setIsOpen(false);
    onSelect(code);
  };

  return (
    <div className="absolute z-40" style={style}>
      <button
        onClick={toggle}
        aria-label={t('language.button')}
        aria-expanded={isOpen}
        aria-haspopup="listbox"
        title={t('language.button')}
        className="bg-stone-800/90 text-white p-3 rounded-lg border-2 border-stone-600 hover:bg-stone-700 transition-all shadow-lg"
      >
        <Languages size={48} className="text-sky-400" />
      </button>
      {isOpen && (
        <ul
          role="listbox"
          aria-label={t('language.list')}
          className="absolute mt-2 min-w-[220px] bg-stone-900/95 border-2 border-stone-600 rounded-lg shadow-2xl py-2"
        >
          {languages.map(({ code, name }) => (
            <li key={code} role="option" aria-selected={code === language}>
              <button
                lang={code}
                onClick={() => choose(code)}
                className={`w-full flex items-center justify-between gap-4 px-4 py-2 text-2xl text-left hover:bg-stone-700 ${code === language ? 'text-yellow-400' : 'text-stone-200'}`}
              >
                {name}
                {code === language && <Check size={24} aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default LanguageMenu;
