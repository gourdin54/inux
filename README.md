# iNUX

**Ta vie, ton OS.**

iNUX réunit au même endroit les choses du quotidien : calendrier, finances, santé, tâches, notes, fichiers, navigateur. Le tout dans une interface soignée, à la manière d'un Mac, sans avoir besoin d'un Mac.

Aujourd'hui, iNUX est une **application web statique** (HTML / CSS / JS sans build) qui imite un bureau. À terme, ce sera une vraie distribution Linux. Pour l'instant, ce n'est pas encore le cas.

## Essayer

👉 **https://gourdin54.github.io/inux/**

Rien à installer : ouvre le lien dans Chrome, Edge ou Firefox, sur un PC, de préférence en grand écran.

- **Application principale** : [`index.html`](index.html)
- **Grille de composants Atomic Design** : [`composants.html`](composants.html)
- **Guide d'architecture** : [`docs/ATOMIC_DESIGN.md`](docs/ATOMIC_DESIGN.md)

## À savoir avant d'essayer

- **C'est une bêta : ça plante parfois.** On voit l'idée, pas encore le produit fini.
- **Tes données restent dans ton navigateur** (`localStorage`). Rien n'est envoyé sur un serveur. Si tu vides les données du site ou changes de navigateur, tu les perds : utilise la fenêtre « Mes données » pour exporter une sauvegarde JSON.
- Au premier lancement, des exemples (événements, tâches, notes, santé) sont déjà remplis pour que tu puisses tout tester.

## Organisation du dépôt

```text
inux/
├── index.html                  # Point d'entrée HTML de l'application
├── composants.html             # Grille interactive des composants (Atomic Design)
├── README.md                   # Documentation du projet
├── LICENSE                     # Licence GNU GPL v3.0
├── .nojekyll                   # Publication directe sur GitHub Pages
├── .gitignore                  # Fichiers ignorés par Git
├── docs/
│   └── ATOMIC_DESIGN.md        # Explication de la structure et guide pratique
├── assets/
│   ├── fonds/                  # Fonds d'écran (.webp)
│   └── icons/                  # Icônes PWA et logo iNUX
├── styles/
│   ├── 00-tokens.css           # Design tokens (couleurs, verre fumé, rayons, ombres)
│   ├── 01-atoms.css            # Atomes (boutons, badges, switchs, orbe IA)
│   ├── 02-molecules.css        # Molécules (tuiles KPI, en-têtes .chd, lignes de liste)
│   ├── 03-organisms.css        # Organismes (panneaux, dock Liquid Glass, modales, pop-ups)
│   ├── 04-templates.css        # Templates & grille showcase
│   └── app/                    # Feuilles CSS complètes de l'application
└── js/
    ├── core/                   # Stockage local, données d'exemple, export/import JSON
    ├── modules/                # Moteur applicatif, Notes, Habitudes, Shell OS / Dock
    └── components-grid.js      # Logique interactive de composants.html
```

## Lancer en local

Aucun outil à installer (`npm` non requis). Lance simplement un serveur HTTP local à la racine :

```bash
python3 -m http.server 8080
```

Puis ouvre `http://localhost:8080/` pour l'application ou `http://localhost:8080/composants.html` pour la grille Atomic Design.

## Licence

iNUX est un logiciel libre sous licence **GNU GPL v3.0** (voir [LICENSE](LICENSE)).
Tu peux l'utiliser, l'étudier, le modifier et le partager, à condition de garder la même licence pour toute version modifiée et de conserver la mention du copyright.

Copyright © 2026 Gourd.
