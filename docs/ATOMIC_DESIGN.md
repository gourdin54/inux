# Guide Atomic Design d'iNUX

Ce guide accompagne la **grille de composants interactive** ([`../composants.html`](../composants.html)) et l'architecture du dépôt réorganisé.
Tout fonctionne **sans Node.js, sans bundler, ni framework** : il suffit d'un simple serveur statique (ou de GitHub Pages).

---

## 1. Ce qui a été simplifié par rapport à l'ancien `index.html`

À l'origine, tout le code vivait dans un seul fichier `index.html` de **5 009 lignes (~617 Ko)** :
- **14 blocs `<style>`** empilés dans le HTML
- **10 blocs `<script>`** en ligne
- **Un logo PNG encodé en base64** (~36 Ko directement dans une balise `<script>`)
- Une ancienne barre de navigation masquée (`<nav class="appbar-old" hidden>`)

Aujourd'hui, `index.html` ne contient **plus aucun CSS ni JS en ligne** (~409 lignes de HTML pur) :

| Élément | Rôle | Emplacement |
| --- | --- | --- |
| Logo vectoriel SVG | Vectorisé sans fond (remplace le base64) | [`assets/icons/inux-logo.svg`](../assets/icons/inux-logo.svg) |
| Styles applicatifs | Feuilles CSS rangées par couche | [`styles/app/`](../styles/app/base.css) |
| Styles Atomic Design | Tokens, Atomes, Molécules, Organismes, Templates | [`styles/`](../styles/00-tokens.css) |
| Couche données locales | Shim `localStorage`, exemples, import/export JSON | [`js/core/`](../js/core/storage-shim.js) |
| Modules applicatifs | Moteur, Notes, Habitudes, Dock & barre d'état | [`js/modules/`](../js/modules/app-core.js) |

---

## 2. Les 6 niveaux Atomic Design dans `styles/`

```text
styles/
├── 00-tokens.css      → Variables CSS (couleurs Obsidian Depth, flous, rayons, ombres)
├── 01-atoms.css       → Boutons, icônes .ico, badges .pill, puces .chip, .rchk, switch, orbe .inxorb
├── 02-molecules.css   → En-têtes .chd, tuiles .sbox/.htile, contrôles .seg, lignes .opr/.rr/.evr
├── 03-organisms.css   → Panneaux .pan, dock Liquid Glass, feuilles modales .sheet, pop-ups, toasts
├── 04-templates.css   → Grilles de mise en page (Bento Accueil, Split Master-Detail, Analytics)
└── app/               → Feuilles CSS complètes de l'application extraites d'index.html
    ├── base.css
    ├── tasks.css
    ├── nav-glass.css
    ├── os-shell.css
    └── obsidian-depth.css
```

### Comment travailler avec au quotidien ?

1. **Pour voir ou copier un composant** : ouvre [`composants.html`](../composants.html). Tu peux filtrer par niveau (*Tokens → Pages*), tester les boutons/switchs/sliders en direct, et copier le HTML prêt à coller.
2. **Pour changer une couleur globale** : modifie les variables dans [`styles/00-tokens.css`](../styles/00-tokens.css) ou [`styles/app/obsidian-depth.css`](../styles/app/obsidian-depth.css).
3. **Pour ajouter une nouvelle fonctionnalité** : crée un fichier dans `js/modules/` et ajoute ses classes dans `styles/02-molecules.css` ou `styles/03-organisms.css` plutôt que d'injecter du CSS en JavaScript.
