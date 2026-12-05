// Two small jobs: switch between English and Korean, and land the passport stamp once.
// Nothing here talks to a server. The language choice is kept in localStorage on this device only.
(function () {
  'use strict';

  var STORAGE_KEY = 'cwc.lang';
  var LANGS = ['en', 'ko'];
  var root = document.documentElement;

  root.classList.add('js');

  function readSaved() {
    try {
      return window.localStorage.getItem(STORAGE_KEY);
    } catch (error) {
      return null; // Storage can be blocked (private mode); fall back to the browser language.
    }
  }

  function save(lang) {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch (error) {
      // Not saving is fine: the page still switches for this visit.
    }
  }

  function pickInitial() {
    var saved = readSaved();
    if (LANGS.indexOf(saved) !== -1) return saved;
    var browser = (navigator.language || 'en').toLowerCase();
    return browser.indexOf('ko') === 0 ? 'ko' : 'en';
  }

  function apply(lang) {
    root.lang = lang;
    document.title = lang === 'ko' ? 'Chang Won Choi · 소프트웨어 엔지니어' : 'Chang Won Choi · Software engineer';
  }

  apply(pickInitial());

  document.addEventListener('DOMContentLoaded', function () {
    var toggle = document.querySelector('[data-lang-toggle]');
    if (toggle) {
      toggle.addEventListener('click', function () {
        var next = root.lang === 'ko' ? 'en' : 'ko';
        apply(next);
        save(next);
      });
    }

    var stamp = document.querySelector('.stamp:not(.stamp-old)');
    if (!stamp) return;
    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced || !('IntersectionObserver' in window)) {
      stamp.classList.add('is-down');
      return;
    }
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          stamp.classList.add('is-down');
          observer.disconnect();
        });
      },
      { threshold: 0.6 }
    );
    observer.observe(stamp);
  });
})();
