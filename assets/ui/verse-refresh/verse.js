/* Presentation only: does not replace navigation, authentication or game handlers. */
'use strict';
(() => {
  document.body.classList.add('verse-ui');
  // Reuse the repository's seasonal calendar; no second date or theme system.
  const welcomeArt=document.querySelector('.verse-art > img');
  if(welcomeArt && document.documentElement.dataset.fvTheme==='christmas') {
    welcomeArt.src='assets/ui/portada_nadal_2026.webp';
    welcomeArt.alt='Els personatges de Fàsia Verse celebren el Nadal en un món màgic.';
  }
  const symbols = {
    portal:'<path d="M5 21V10a7 7 0 0 1 14 0v11M2 21h20M9 21V11a3 3 0 0 1 6 0v10"/>',
    crystal:'<path d="m12 2 8 10-8 10-8-10zM12 2l-3 10 3 10 3-10zM4 12h16"/>',
    star:'<path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1.1 6.2-5.6-3-5.6 3 1.1-6.2L3 9.6l6.2-.9z"/>'
  };
  document.querySelectorAll('[data-verse-icon]').forEach(el => {
    el.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${symbols[el.dataset.verseIcon] || symbols.star}</svg>`;
    el.setAttribute('aria-hidden', 'true');
  });
  const kicker=document.querySelector('.game-selector-kicker');
  if(kicker) kicker.innerHTML='<img class="verse-inline-mark" src="assets/ui/verse-refresh/mark.svg" alt=""> LA TEVA BIBLIOTECA';
  // Legacy topic cards are divs. Give keyboard users the same existing click behavior.
  document.querySelectorAll('.topic[data-topic], .session-card[data-session]').forEach(card=>{
    if(card.tagName==='BUTTON') return;
    card.setAttribute('role','button'); card.tabIndex=0;
    card.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();card.click();}});
  });
})();
