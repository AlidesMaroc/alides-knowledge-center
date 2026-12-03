// Enrichissements : sans ce script, les appels mènent aux sources citées en bas de page et « Dans ce dossier » au sommaire en bas de page.
(function () {
  'use strict';
  var large = window.matchMedia('(min-width:75em)');
  // --- « Dans ce dossier » : panneau plein écran sous 1200 px
  var commandes = document.querySelectorAll('a.commande'), panneau = document.getElementById('panneau'), sommaire = document.getElementById('dans-ce-dossier');
  if (commandes.length && panneau && sommaire && panneau.showModal) {
    panneau.querySelector('.corps').appendChild(sommaire.cloneNode(true)).removeAttribute('id');
    commandes.forEach(function (c) { c.addEventListener('click', function (e) { e.preventDefault(); panneau.showModal(); }); });
    panneau.querySelector('.entete button').addEventListener('click', function () { panneau.close(); });
    panneau.addEventListener('click', function (e) { if (e.target.closest('a[href]')) panneau.close(); });
  }
  // --- fiches de source : dans la marge au-delà de 1200 px, en panneau bas en dessous
  var fiche = document.getElementById('fiche'), article = document.querySelector('.article'), ouvreur = null;
  function fermer() { if (fiche.open) fiche.close(); }
  if (fiche && fiche.showModal) {
    document.addEventListener('click', function (e) {
      var a = e.target.closest('a.appel'); if (!a) return;
      var li = document.getElementById(a.getAttribute('href').slice(1)), ref = li && li.querySelector('.ref'); if (!ref) return;
      e.preventDefault();
      if (fiche.open) { var meme = ouvreur === a; fiche.close(); if (meme) return; }
      ouvreur = a; a.setAttribute('aria-expanded', 'true');
      fiche.querySelector('.petit').textContent = 'Source ' + a.dataset.n;
      fiche.querySelector('.ref').innerHTML = ref.innerHTML;
      var vise = fiche.querySelector('.vise'); vise.hidden = !a.dataset.loc; vise.lastChild.textContent = ' ' + (a.dataset.loc || '');
      var pub = fiche.querySelector('.public'), lien = li.querySelector('a.public'); pub.hidden = !lien; if (lien) pub.firstChild.setAttribute('href', lien.getAttribute('href'));
      fiche.querySelector('.actions a').setAttribute('href', a.getAttribute('href'));
      if (large.matches) {
        fiche.className = 'fiche marge';
        fiche.style.top = Math.max(0, a.getBoundingClientRect().top - article.getBoundingClientRect().top - 12) + 'px';
        fiche.show(); fiche.querySelector('button').focus({ preventScroll: true });
      } else { fiche.className = 'fiche bas'; fiche.style.top = ''; fiche.showModal(); }
    });
    fiche.querySelector('button').addEventListener('click', fermer);
    fiche.querySelector('.actions a').addEventListener('click', fermer);
    fiche.addEventListener('click', function (e) { if (e.target === fiche && fiche.classList.contains('bas')) fermer(); });
    fiche.addEventListener('close', function () { if (ouvreur) { ouvreur.removeAttribute('aria-expanded'); ouvreur.focus({ preventScroll: true }); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && fiche.open && fiche.classList.contains('marge')) fermer(); });
    large.addEventListener('change', fermer);
  }
  // --- section en cours : dans le sommaire du dossier et dans les onglets d'une page
  var liens = {};
  document.querySelectorAll('.dossier a[href^="#"], .onglets a[href^="#"]').forEach(function (a) { var id = a.getAttribute('href').slice(1); if (id !== 'contenu') (liens[id] = liens[id] || []).push(a); });
  var cibles = Object.keys(liens).map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if (cibles.length && 'IntersectionObserver' in window) {
    var marquer = function (id) { Object.keys(liens).forEach(function (k) { liens[k].forEach(function (a) { if (k === id) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); }); }); };
    var obs = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.isIntersecting) marquer(x.target.id); }); }, { rootMargin: '-15% 0px -70% 0px' });
    cibles.forEach(function (s) { obs.observe(s); });
  }
  // --- téléchargements : sur le site, des liens ordinaires. Dans la visionneuse d'artefacts, une page ne peut ni ouvrir un PDF ni lancer un téléchargement elle-même : le fichier est remis par la capacité prévue pour cela, après accord du lecteur.
  if (window.claude && typeof window.claude.use === 'function') {
    var capacite = window.claude.use('downloads').catch(function () { return null; });
    var avis = function (a, texte) {
      var p = a.querySelector('.poids') || a.parentNode.querySelector('.poids'); if (!p) return;
      if (!p.hasAttribute('data-origine')) p.setAttribute('data-origine', p.textContent);
      p.textContent = texte || p.getAttribute('data-origine');
    };
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[data-fichier]') : null; if (!a) return;
      e.preventDefault();
      capacite.then(function (dl) {
        if (!dl) throw { code: 'unavailable' };
        return fetch(a.getAttribute('href')).then(function (r) { if (!r.ok) throw { code: 'unavailable' }; return r.blob(); })
          .then(function (b) { return dl.save({ filename: a.getAttribute('href'), data: b }); });
      }).then(function () { avis(a, ''); }, function (err) { if (!err || err.code !== 'declined') avis(a, 'Téléchargement indisponible dans cet aperçu.'); });
    });
  }
})();
