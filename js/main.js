/* CyngeneticMaster — démarrage. */
(function (CM) {
  'use strict';
  const $ = CM.$, G = CM.G, UI = CM.UI;

  CM.PATCHNOTES = [
    { v: '0.1.0', date: '2026-12-01', items: [
      'Première version de CyngeneticMaster, la version « Master » de Cyngenetic : tout l’univers du jeu devient des cartes à collectionner.',
      CM.fmt(CM.TOTAL) + ' cartes en 7 albums : Registre des Ancêtres (tous les prénoms des 9 pays), Métiers & Passions, Villes & Pays, Gazette de l’Histoire, Monde Fictif, Préhistoire et Archives de Cyn.',
      'Six raretés (Commune, Peu commune, Rare, Épique, Légendaire, Mythique) et trois finitions (Brillante, Dorée, Hélice).',
      'Six enveloppes : Lignée (gratuite toutes les 8 minutes), Registre, Mémoire, Mondes, Master et Coffret Hélice, avec ouverture animée, garanties Épique, Légendaire et Mythique, et enveloppes surprises.',
      'La Joute des Lignées : duels en 5 manches (Force, Esprit, Aura), terrains et triangle des familles, Sursaut de Cyn.',
      'La Tour des Lignées : 30 étages, un gardien tous les 5 étages et Aze au sommet. Duel libre avec bonus de première victoire du jour.',
      'Mémoire de Cyn : un quiz de 10 questions tirées des données de Cyngenetic.',
      'Expéditions : 6 destinations, de 5 minutes à 8 heures.',
      'Marché : le Comptoir de Cyn (6 cartes toutes les 4 heures), les enveloppes à acheter et la vente des doublons.',
      'Progression : niveaux et titres jusqu’au niveau 100, fusion des doublons (niveaux de carte 1 à 5), quêtes du jour, récompense quotidienne sur 7 jours, 52 succès, récompenses de séries complètes et 8 dos de carte.',
      'Sauvegarde dans le navigateur, avec un code à copier pour changer d’appareil.'
    ] }
  ];

  function boot() {
    G.load();
    $('#brand').onclick = function () { UI.go('home'); };
    $('#chipLv').onclick = function () { UI.go('profile'); };
    $('#chipCyn').onclick = function () { if (G.unlocked('market')) UI.go('market'); };
    $('#chipEnv').onclick = function () { UI.go('home'); };
    $('#chipCyn').style.cursor = 'pointer'; $('#chipEnv').style.cursor = 'pointer';
    document.addEventListener('pointerdown', function once() { CM.Snd.unlock(); document.removeEventListener('pointerdown', once); }, { once: true });
    const h = location.hash.slice(1);
    UI.go(['home', 'album', 'play', 'tower', 'quiz', 'exp', 'deck', 'market', 'profile'].indexOf(h) >= 0 ? h : 'home');
    if (G.isNewPlayer() && !G.seenVersion()) UI.welcome();
    else if (G.seenVersion() !== CM.VERSION) setTimeout(UI.notes, 400);
    G.setSeenVersion(CM.VERSION);
    G.checkAch();
    setInterval(UI.tick, 1000);
    window.__CM = CM;   // accès pour les tests dans la console
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})(window.CM);
