// One job: switch between English and Korean, and let the stamp land again when the language changes.
// Nothing here talks to a server. The language choice is kept in localStorage on this device only.
(function () {
  'use strict';

  var STORAGE_KEY = 'cwc.lang';
  var LANGS = ['en', 'ko'];
  var TITLES = { en: 'Chang Won Choi · Software engineer', ko: 'Chang Won Choi · 소프트웨어 엔지니어' };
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

  function markButtons(lang) {
    var buttons = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].setAttribute('aria-pressed', String(buttons[i].getAttribute('data-lang') === lang));
    }
  }

  function restamp() {
    var stamp = document.querySelector('.seal');
    if (!stamp) return;
    stamp.classList.remove('restamp');
    void stamp.getBoundingClientRect(); // Restart the animation even on a quick second switch.
    stamp.classList.add('restamp');
  }

  function apply(lang) {
    root.lang = lang;
    document.title = TITLES[lang];
    markButtons(lang);
  }

  apply(pickInitial());

  document.addEventListener('DOMContentLoaded', function () {
    markButtons(root.lang);
    var buttons = document.querySelectorAll('[data-lang]');
    for (var i = 0; i < buttons.length; i += 1) {
      buttons[i].addEventListener('click', function (event) {
        var next = event.currentTarget.getAttribute('data-lang');
        if (next === root.lang) return;
        apply(next);
        save(next);
        restamp();
      });
    }
  });
})();
