/* Massajiva site header: scroll behaviour and the slide-in menu. Shared by every page. */
(function () {
  'use strict';
  var nav = document.getElementById('mnav');
  if (!nav) return;
  var drawer = document.getElementById('mnavDrawer');
  var overlay = document.getElementById('mnavOverlay');
  var burger = document.getElementById('mnavOpen');

  // Tightens after a short scroll, hides on the way down the page, returns on the way up.
  var lastY = window.scrollY, downFrom = window.scrollY, hiddenAt = 0;
  function onScroll() {
    var y = window.scrollY;
    var upThreshold = window.innerWidth <= 768 ? 80 : 0; // phones: a deliberate scroll up, not a wobble
    nav.classList.toggle('scrolled', y > 40);
    if (drawer && drawer.classList.contains('open')) { lastY = y; return; }
    if (y <= 80) {
      nav.classList.remove('mnav--hidden');
      downFrom = y; hiddenAt = 0;
    } else if (y > lastY) {
      downFrom = Math.min(downFrom, y);
      if (y > downFrom + 10) { nav.classList.add('mnav--hidden'); hiddenAt = y; }
    } else if (y < lastY) {
      downFrom = y;
      if (hiddenAt > 0 && y < hiddenAt - upThreshold) { nav.classList.remove('mnav--hidden'); hiddenAt = 0; }
    }
    lastY = y;
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();
  if (!drawer) return; // ad landing pages have no menu

  function setMenu(open) {
    drawer.classList.toggle('open', open);
    overlay.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    burger.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) document.getElementById('mnavClose').focus(); else burger.focus();
  }
  burger.addEventListener('click', function () { setMenu(true); });
  document.getElementById('mnavClose').addEventListener('click', function () { setMenu(false); });
  overlay.addEventListener('click', function () { setMenu(false); });
  drawer.querySelectorAll('a').forEach(function (a) {
    a.addEventListener('click', function () {
      drawer.classList.remove('open'); overlay.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true'); burger.setAttribute('aria-expanded', 'false');
      document.body.style.overflow = '';
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && drawer.classList.contains('open')) setMenu(false);
  });
})();
