<div align="center">
  <img src="assets/icons/inux-icon-512.png" alt="iNUX logo" width="200">

  <p align="center">
    <img src="https://img.shields.io/badge/HTML5-E34F26?logo=html5&logoColor=white" alt="HTML5">
    <img src="https://img.shields.io/badge/CSS3-1572B6?logo=css&logoColor=white" alt="CSS3">
    <img src="https://img.shields.io/badge/JavaScript-F7DF1E?logo=javascript&logoColor=black" alt="JavaScript">
    <img src="https://img.shields.io/badge/Atomic%20Design-4A95FF" alt="Atomic Design">
    <img src="https://img.shields.io/badge/GitHub%20Pages-222222?logo=githubpages&logoColor=white" alt="GitHub Pages">
  </p>

  <p align="center">
    <img src="https://img.shields.io/badge/Version-Alpha%200.2.3-030406" alt="Alpha 0.2.3">
    <img src="https://img.shields.io/badge/Th%C3%A8me-Obsidian%20Depth-4A95FF" alt="Obsidian Depth">
    <img src="https://img.shields.io/badge/Licence-GPL%20v3.0-BD0000?logo=gnu&logoColor=white" alt="GNU GPL v3.0">
  </p>

  <p align="center">
    <i>Ta vie, ton OS — calendrier, finances, santé, tâches, notes, fichiers et navigateur réunis dans une interface web statique.</i><br>
    Démo <a href="https://gourdin54.github.io/inux/">gourdin54.github.io/inux</a> · Dépôt <a href="https://github.com/gourdin54/inux">gourdin54/inux</a>
  </p>
</div>

---

iNUX réunit au même endroit les choses du quotidien : calendrier, finances, santé, tâches, notes, fichiers, navigateur. Le tout dans une interface soignée, à la manière d'un Mac, sans avoir besoin d'un Mac.

Aujourd'hui, iNUX est une **application web statique** (HTML / CSS / JS sans build) qui imite un bureau. À terme, ce sera une vraie distribution Linux. Pour l'instant, ce n'est pas encore le cas.

## Essayer

Ouvre simplement **https://gourdin54.github.io/inux/** dans Chrome, Edge ou Firefox, sur un PC, de préférence en grand écran.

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
│   └── icons/                  # Icônes PWA et logo vectoriel SVG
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
