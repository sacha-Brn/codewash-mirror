# ADR 0007 : Rapport de bug envoyé à un serveur, avec repli fichier et e-mail

- **Statut :** Acceptée
- **Date :** 2026-11-28 (rédigée le 2026-11-29)
- **Dette liée :** DEBT-22 · Guide : [`docs/BUG_REPORTING.md`](../BUG_REPORTING.md)

## Contexte

Le bouton Bug n'affichait qu'un message. La mission demande un contact configurable, un rapport
complet (captures d'écran, fichiers de jeu, journaux d'erreurs), et pose deux questions : comment
l'envoyer, et comment **tester** qu'il est reçu.

## Décision

- **Envoi principal : POST HTTP** du rapport JSON vers un `endpoint` configuré.
- **Repli** si pas de serveur ou en cas d'échec : le rapport est **téléchargé** en `.json` et un
  **e-mail prérempli** s'ouvre vers `contactEmail`, avec la consigne de joindre le fichier.
- **Configuration sans recompiler** : `public/bug-report.config.json`, lisible et modifiable dans le
  jeu compilé.
- **Serveur de réception fourni** (`npm run bug-report-server`) : enregistre chaque rapport en
  fichier ; nom de fichier nettoyé et taille limitée.
- **Six petits modules** dans `src/bugReport/` (configuration, journaux, pièces jointes, construction,
  envoi) et une modale qui reçoit ses **services par une prop** : tout se teste sans réseau.
- Electron ouvre les liens `mailto:` dans le client e-mail et bloque les autres fenêtres.

## Solutions envisagées

| Option | Pour | Contre |
|---|---|---|
| **Serveur HTTP + repli** (retenu) | Réception **prouvable** par un test de bout en bout ; pièces jointes possibles. | Il faut héberger le serveur pour un usage réel. |
| E-mail seul (`mailto:`) | Rien à héberger. | Un lien `mailto:` ne porte pas de pièce jointe ; impossible de vérifier la réception automatiquement. |
| Service tiers (Sentry…) | Outil complet. | Données d'enfants envoyées à un tiers, compte à gérer, hors périmètre. |

## Conséquences

- Un test de bout en bout lance le vrai serveur, envoie avec le vrai code et compare le fichier reçu.
- Le rapport contient tout le `localStorage` si la case est cochée : à garder en tête pour la
  confidentialité (case décochable, contact choisi par l'école).
- L'e-mail préparé reste en anglais : il s'adresse à la personne qui maintient le jeu.
