# CyngeneticMaster — notes de mise à jour

Un jeu d'**Aze Le Onze**. La version « Master » de [Cyngenetic](https://azeleonze.github.io/cyngenetic/) : tout l'univers du jeu devient des cartes à collectionner.

## 0.1.0 — 2026-12-01

Première version jouable.

### Les cartes
- 5 143 cartes en 7 albums et 38 séries, toutes tirées des données de Cyngenetic (`tools/build-data.js` les extrait de `lignee-1900.html`) :
  - **Registre des Ancêtres** : les 3 847 prénoms des 9 pays. Plus un prénom était rare, plus sa carte l'est ; la fiche montre sa popularité siècle par siècle.
  - **Métiers & Passions** : 263 métiers, 20 vocations de star, 122 passions.
  - **Villes & Pays** : les 9 pays et leurs 492 villes, en timbres-poste avec la carte du pays.
  - **Gazette de l'Histoire** : 16 guerres et 36 évènements.
  - **Monde Fictif** : 12 races, 6 classes, 28 pouvoirs, 50 monstres.
  - **Préhistoire** : 6 ères, 29 découvertes, 11 bêtes, 7 totems, 10 lieux.
  - **Archives de Cyn** : 103 succès, 22 thèmes, 13 cadres, 21 titres et les 20 Chroniques de Cyn.
- Six raretés : Commune, Peu commune, Rare, Épique, Légendaire, Mythique.
- Trois finitions : Brillante (+1), Dorée (+2), Hélice (+3).
- Chaque carte a trois valeurs de duel : Force, Esprit, Aura.

### Les enveloppes
- Enveloppe Lignée gratuite toutes les 8 minutes (réserve de 8, +1 tous les 10 niveaux).
- Enveloppes Registre, Mémoire, Mondes et Master à acheter ; Coffret Hélice en récompense.
- Ouverture animée : sceau de cire du logo Cyn, hélice de lumière, cartes retournées une à une, effets selon la rareté.
- Garanties : une Épique au plus tard toutes les 10 enveloppes, une Légendaire toutes les 40, une Mythique toutes les 250.
- Une enveloppe Lignée peut cacher une Master ou un Coffret Hélice.

### Les modes de jeu
- **La Joute des Lignées** : duels en 5 manches, épreuve tirée à chaque manche, terrain, triangle Histoire > Préhistoire > Fictif > Histoire, Sursaut de Cyn.
- **La Tour des Lignées** : 30 étages, un gardien tous les 5 étages, Aze au sommet.
- **Duel libre** contre un archiviste de ta force, avec une Enveloppe Lignée pour la première victoire du jour.
- **Mémoire de Cyn** : quiz de 10 questions fabriquées à partir des données de Cyngenetic.
- **Expéditions** : 6 destinations de 5 minutes à 8 heures.
- **Marché** : le Comptoir de Cyn (6 cartes toutes les 4 heures), les enveloppes et la vente des doublons.

### La progression
- Niveaux et titres jusqu'à « CyngeneticMaster » au niveau 100, avec une récompense à chaque niveau.
- Fusion des doublons : chaque carte monte du niveau 1 au niveau 5 (+1 à chaque valeur par niveau).
- Trois quêtes du jour (+1 enveloppe si les trois sont faites), récompense quotidienne sur 7 jours, 52 succès, récompense à chaque série complétée, 8 dos de carte.
- Sauvegarde dans le navigateur, avec un code à copier pour changer d'appareil.
