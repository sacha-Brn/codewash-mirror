import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import App from '../App';
import ResetModal from '../components/modals/ResetModal';
import ParentalVerificationModal from '../components/ui/ParentalVerificationModal';
import AchievementToast from '../components/ui/AchievementToast';
import { I18nProvider } from '../i18n/I18nProvider';
import { STORAGE_KEY } from '../i18n/i18n';

// Mission Translation (DEBT-25) : le jeu complet en français, et les comportements qui dépendent
// de la langue (mot à taper, réponse du contrôle parental).
beforeEach(() => {
  vi.stubGlobal(
    'Audio',
    vi.fn(function () {
      this.play = vi.fn(() => Promise.resolve());
      this.pause = vi.fn();
      this.addEventListener = vi.fn();
      this.removeEventListener = vi.fn();
    }),
  );
});

const inFrench = (ui) =>
  render(
    <I18nProvider storage={localStorage} preferred={['fr-FR']}>
      {ui}
    </I18nProvider>,
  );

describe('le jeu en français', () => {
  it('affiche le menu, les compétences et les succès en français', () => {
    inFrench(<App />);
    expect(screen.getAllByText('Succès').length).toBeGreaterThan(0);
    expect(screen.getByText('Succès spéciaux')).toBeInTheDocument();
    expect(screen.getAllByText('Table d’enchantement').length).toBeGreaterThan(0);
    expect(screen.getByText('Réglages')).toBeInTheDocument();
    expect(screen.getByText('Thèmes et cosmétiques')).toBeInTheDocument();
    expect(document.documentElement.lang).toBe('fr');
  });

  it('passe de l’anglais au français depuis le bouton du menu principal', () => {
    render(
      <I18nProvider storage={localStorage} preferred={['en-US']}>
        <App />
      </I18nProvider>,
    );
    expect(screen.getByText('Special Achievements')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Language' }));
    fireEvent.click(screen.getByRole('button', { name: 'Français' }));
    expect(screen.getByText('Succès spéciaux')).toBeInTheDocument();
    expect(localStorage.getItem(STORAGE_KEY)).toBe('fr');
  });

  it('la suppression de la progression demande de taper EFFACER', () => {
    const onConfirm = vi.fn();
    inFrench(<ResetModal isOpen onClose={() => {}} onConfirm={onConfirm} />);
    expect(screen.getByText('EFFACER')).toBeInTheDocument();
    const input = document.querySelector('input');
    fireEvent.change(input, { target: { value: 'DELETE' } });
    fireEvent.submit(input.closest('form'));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText('Veuillez taper EFFACER pour confirmer.')).toBeInTheDocument();
    fireEvent.change(input, { target: { value: 'effacer' } });
    fireEvent.submit(input.closest('form'));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('le contrôle parental attend « disquette »', () => {
    const onVerified = vi.fn();
    inFrench(<ParentalVerificationModal isOpen onClose={() => {}} onVerified={onVerified} />);
    expect(screen.getByText('Qu’est-ce que c’est ?')).toBeInTheDocument();
    const input = document.querySelector('input');
    fireEvent.change(input, { target: { value: 'disquette' } });
    fireEvent.submit(input.closest('form'));
    expect(onVerified).toHaveBeenCalledTimes(1);
  });

  it('les paliers de succès sont traduits', () => {
    inFrench(<AchievementToast achievementId="phantom_hunter" tierIndex={1} />);
    expect(screen.getByText('SUCCÈS DÉBLOQUÉ !')).toBeInTheDocument();
    expect(screen.getByText('Chasseur de fantômes d’argent')).toBeInTheDocument();
    expect(screen.getByText('Rang Argent')).toBeInTheDocument();
  });
});
