import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import LanguageMenu from '../LanguageMenu';
import { I18nProvider } from '../../../i18n/I18nProvider';

const renderMenu = (props = {}) =>
  render(
    <I18nProvider storage={localStorage} preferred={['en-US']}>
      <LanguageMenu {...props} />
    </I18nProvider>,
  );

describe('LanguageMenu', () => {
  it('affiche un bouton qui ouvre la liste de toutes les langues', () => {
    const onOpen = vi.fn();
    renderMenu({ onOpen });
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('listbox', { name: 'Choose a language' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'English' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByRole('option', { name: 'Français' })).toHaveAttribute(
      'aria-selected',
      'false',
    );
  });

  it('change la langue du jeu et referme la liste', () => {
    const onSelect = vi.fn();
    renderMenu({ onSelect });
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(onSelect).toHaveBeenCalledWith('fr');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Langue' })).toBeInTheDocument();
  });

  it('se referme au second clic sans prévenir une nouvelle ouverture', () => {
    const onOpen = vi.fn();
    renderMenu({ onOpen });
    const button = screen.getByRole('button', { name: 'Language' });
    fireEvent.click(button);
    fireEvent.click(button);
    expect(onOpen).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('fonctionne sans callbacks', () => {
    renderMenu();
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(screen.getByRole('button', { name: 'Langue' })).toBeInTheDocument();
  });
});
