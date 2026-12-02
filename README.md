# mes-tirages

Tirage au sort secret façon Secret Santa : on entre les noms (ou on importe un PDF),
chacun reçoit une personne à qui offrir un cadeau, jamais lui-même.

## Lancer le projet

```bash
npm start
```

Puis ouvrir <http://localhost:3000>.

> Le code utilise des modules JavaScript (`import` / `export`) : il faut passer par un
> serveur local. Un double-clic sur `index.html` affiche la page sans qu'elle fonctionne.
> Autres options : `python -m http.server 8000` ou l'extension VS Code « Live Server ».

## Tests

```bash
npm test
```

## Structure

```
index.html              Structure de la page (HTML uniquement)
css/style.css           Tous les styles
img/                    Icônes du site (onglet du navigateur, écran d'accueil)
js/
  main.js               Point d'entrée : branche chaque section
  state.js              Données (participants, exclusions, résultats) + sauvegarde
  draw.js               Algorithme du tirage (sans DOM, testé)
  pdf-reader.js         Lecture d'un PDF et détection des noms
  pdf-layout.js         Remise en ordre du texte : tableaux, colonnes, numéros (testé)
  utils.js              Fonctions utilitaires
  ui/
    render.js           Affichage de la page à partir des données
    participants.js     Section 1 : ajout / suppression des noms
    pdf-import.js       Import d'une liste PDF
    exclusions.js       Section 2 : exclusions
    draw-section.js     Section 3 : lancer / annuler / copier
    reveal.js           Fenêtre de révélation secrète
tests/
  draw.test.js          Tests de l'algorithme
  pdf-layout.test.js    Tests de la lecture des tableaux PDF
```

## Mise en ligne

GitHub Pages : Settings → Pages → branche `main`, dossier `/ (root)`.
