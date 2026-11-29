import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import CosmeticsDrawer from '../CosmeticsDrawer';
import GlobalStyles from '../../ui/GlobalStyles';

// Mission Performance (DEBT-27) : fermé, le tiroir est seulement décalé hors de l'écran.
// Ses aperçus animés (bordures, auras) doivent être en pause pour ne plus occuper le processeur.
const props = {
  activeTheme: 'minecraft',
  setActiveTheme: () => {},
  selectedBorder: null,
  setSelectedBorder: () => {},
  borderColor: '#ffffff',
  setBorderColor: () => {},
  unlockedBorders: [],
};

describe('CosmeticsDrawer : animations en pause quand il est fermé', () => {
  it('fermé : porte la classe qui met ses animations en pause', () => {
    render(<CosmeticsDrawer {...props} isOpen={false} />);
    expect(screen.getByTestId('cosmetics-drawer')).toHaveClass(
      'drawer-closed',
      '-translate-x-full',
    );
  });

  it('ouvert : les animations tournent normalement', () => {
    render(<CosmeticsDrawer {...props} isOpen />);
    expect(screen.getByTestId('cosmetics-drawer')).not.toHaveClass('drawer-closed');
    expect(screen.getByTestId('cosmetics-drawer')).toHaveClass('translate-x-0');
  });

  it('la règle CSS met en pause le tiroir et tout son contenu', () => {
    const { container } = render(<GlobalStyles />);
    expect(container.querySelector('style').textContent).toMatch(
      /\.drawer-closed,\s*\.drawer-closed \*\s*{\s*animation-play-state: paused !important;/,
    );
  });
});
