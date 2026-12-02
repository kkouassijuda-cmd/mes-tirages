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
voir.html               Page d'un participant à distance (son résultat seulement)
css/style.css           Tous les styles
img/                    Icônes du site (onglet du navigateur, écran d'accueil)
vendor/pdfjs/           pdf.js 3.11.174, hébergé avec le site (voir VERSION.txt)
vendor/qrcode/          qrcode-generator 1.4.4 (QR codes), hébergé avec le site
vercel.json             En-têtes de sécurité envoyés par Vercel
js/
  main.js               Point d'entrée : branche chaque section
  state.js              Données (participants, exclusions, résultats) + sauvegarde
  draw.js               Algorithme du tirage (sans DOM, testé)
  pin.js                Code organisateur (empreinte, blocage après 5 erreurs)
  ticket.js             Lien personnel chiffré d'un participant (testé)
  qr.js                 QR code à l'écran (SVG) et en image (PNG)
  voir.js               Page participant : lit et affiche son lien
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
    share.js            QR codes et liens des participants à distance
    pin-dialog.js       Fenêtre de saisie du code organisateur
tests/
  draw.test.js          Tests de l'algorithme
  pdf-layout.test.js    Tests de la lecture des tableaux PDF
  security.test.js      Tests de sécurité (données, code organisateur)
  ticket.test.js        Tests des liens personnels
```

## Sécurité

- **XSS** : tout texte saisi passe par `escapeHtml` avant d'être inséré dans la page.
- **Content-Security-Policy** (`vercel.json`) : seuls les scripts du site lui-même peuvent
  s'exécuter ; pas de script en ligne, pas d'`eval`, pas d'iframe autour du site.
- **pdf.js hébergé localement** (`vendor/pdfjs/`) : aucun script ne vient d'un domaine tiers.
  La faille CVE-2024-4367 est neutralisée par `isEvalSupported: false` et par la CSP.
- **Limites** : PDF de 10 Mo et 50 pages maximum, 500 participants, 60 caractères par nom, 2000 exclusions.
- **Données sauvegardées** : relues et validées au chargement (`sanitizeState`), jamais utilisées telles quelles.
- **Code organisateur (4 chiffres)** : choisi au lancement du tirage, il protège « voir tous les
  résultats », « refaire », « annuler » et « tout effacer ». Seule une empreinte SHA-256 salée est
  enregistrée. 5 erreurs = blocage de 60 s (même après rechargement). Pendant un tirage, la liste
  est verrouillée. *Code oublié :* vider les données du site dans le navigateur.
- **Anti-triche** : ouvrir un cadeau marque l'étiquette « Déjà regardé » immédiatement, même si
  la fenêtre est fermée avec Échap.
- **Tirage** : couplage parfait (algorithme de Kuhn) avec le hasard cryptographique du navigateur
  (`crypto.getRandomValues`) — quelques millisecondes même avec 500 participants.
- **Noms** : caractères invisibles retirés (`normalizeName`), pour éviter les faux doublons.
- **`npm start`** n'écoute que sur `localhost` (invisible depuis le Wi-Fi).

- **Participants à distance** : chaque personne reçoit un QR code + un lien `voir.html#…`.
  Le résultat est chiffré (AES-GCM) dans la partie après `#`, qui n'est jamais envoyée au
  serveur. La page n'affiche que le résultat de cette personne ; un lien modifié est refusé.
  Celui qui a le lien a le secret (comme une enveloppe) : il ne faut pas le transférer.
  Un nouveau tirage rend les anciens liens faux : la date du tirage est affichée pour s'y retrouver.

**Limite connue :** sans serveur, les résultats sont stockés dans le navigateur de l'ordinateur
qui fait le tirage ; une personne qui maîtrise les outils de développement (F12) peut les lire.

## Mise en ligne

Vercel : chaque `git push` sur `main` met le site à jour (en-têtes de sécurité dans `vercel.json`).
