/* Hyeongmin Lee — Portfolio interactions
   - theme toggle (follows prefers-color-scheme until the user picks one)
   - mobile navigation
   - project filter
   - scroll reveal + active nav link
   - print / PDF button
*/
(function () {
  'use strict';

  var root = document.documentElement;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  var darkMedia = window.matchMedia('(prefers-color-scheme: dark)');

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }
  function safeSet(key, value) {
    try { localStorage.setItem(key, value); } catch (e) { /* private mode */ }
  }

  /* ---------- Theme ---------- */
  var themeToggle = document.getElementById('themeToggle');

  function currentTheme() {
    var explicit = root.getAttribute('data-theme');
    if (explicit === 'dark' || explicit === 'light') return explicit;
    return darkMedia.matches ? 'dark' : 'light';
  }

  function syncThemeButton() {
    if (!themeToggle) return;
    var isDark = currentTheme() === 'dark';
    var label = isDark ? '라이트 모드로 전환' : '다크 모드로 전환';
    themeToggle.setAttribute('aria-label', label);
    themeToggle.setAttribute('title', label);
    themeToggle.setAttribute('aria-pressed', String(isDark));
    var themeMeta = document.querySelector('meta[name="theme-color"]:not([media])');
    if (!themeMeta) {
      // keep browser UI color in step with the active theme
      var metas = document.querySelectorAll('meta[name="theme-color"]');
      var active = isDark ? '#080d1a' : '#ffffff';
      for (var i = 0; i < metas.length; i++) {
        if (!metas[i].getAttribute('media')) metas[i].setAttribute('content', active);
      }
    }
  }

  if (themeToggle) {
    syncThemeButton();
    themeToggle.addEventListener('click', function () {
      var next = currentTheme() === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      safeSet('theme', next);
      syncThemeButton();
    });
  }

  if (darkMedia && typeof darkMedia.addEventListener === 'function') {
    darkMedia.addEventListener('change', function () {
      if (!root.hasAttribute('data-theme')) syncThemeButton();
    });
  }

  /* ---------- Header state ---------- */
  var header = document.querySelector('.site-header');
  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
  }

  /* ---------- Mobile nav ---------- */
  var menuToggle = document.getElementById('menuToggle');
  var mobileNav = document.getElementById('mobileNav');

  function closeMenu() {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', '메뉴 열기');
    mobileNav.hidden = true;
  }
  function openMenu() {
    if (!menuToggle || !mobileNav) return;
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', '메뉴 닫기');
    mobileNav.hidden = false;
  }

  if (menuToggle && mobileNav) {
    menuToggle.addEventListener('click', function () {
      if (menuToggle.getAttribute('aria-expanded') === 'true') closeMenu();
      else openMenu();
    });
    mobileNav.addEventListener('click', function (e) {
      if (e.target && e.target.closest('a')) closeMenu();
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') closeMenu();
    });
    window.addEventListener('resize', function () {
      if (window.innerWidth > 900) closeMenu();
    });
  }

  /* ---------- Scroll reveal ---------- */
  var revealEls = Array.prototype.slice.call(document.querySelectorAll('.reveal'));
  if (revealEls.length) {
    if ('IntersectionObserver' in window && !reduceMotion.matches) {
      var revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

      revealEls.forEach(function (el) { revealObserver.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  /* ---------- Active nav link (scroll spy) ---------- */
  var navLinks = Array.prototype.slice.call(document.querySelectorAll('.nav a[href^="#"]'));
  if (navLinks.length && 'IntersectionObserver' in window) {
    var linkById = {};
    var spyTargets = [];
    navLinks.forEach(function (link) {
      var id = link.getAttribute('href').slice(1);
      var section = document.getElementById(id);
      if (section) {
        linkById[id] = link;
        spyTargets.push(section);
      }
    });

    var setActive = function (id) {
      navLinks.forEach(function (link) {
        link.classList.toggle('is-active', link.getAttribute('href') === '#' + id);
      });
    };

    var spyObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    spyTargets.forEach(function (section) { spyObserver.observe(section); });
  }

  /* ---------- Project filter ---------- */
  var filterButtons = Array.prototype.slice.call(document.querySelectorAll('.filter-btn'));
  var projectCards = Array.prototype.slice.call(document.querySelectorAll('.project-card'));
  var projectCount = document.getElementById('projectCount');

  function applyFilter(filter) {
    var visible = 0;
    var label = '총 ';
    filterButtons.forEach(function (btn) {
      var isActive = btn.getAttribute('data-filter') === filter;
      btn.classList.toggle('is-active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
      if (isActive) label = btn.textContent.trim() + ' · ';
    });

    projectCards.forEach(function (card) {
      var cats = (card.getAttribute('data-categories') || '').split(/\s+/);
      var show = filter === 'all' || cats.indexOf(filter) !== -1;
      card.classList.toggle('is-hidden', !show);
      card.classList.remove('card-enter');
      if (show) {
        visible += 1;
        if (!reduceMotion.matches) {
          void card.offsetWidth; // restart the enter animation
          card.classList.add('card-enter');
        }
      }
    });

    if (projectCount) {
      projectCount.textContent = filter === 'all'
        ? '총 ' + visible + '개 프로젝트'
        : label + visible + '개 프로젝트';
    }
  }

  if (filterButtons.length) {
    filterButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        applyFilter(btn.getAttribute('data-filter') || 'all');
      });
    });
  }

  /* ---------- Print / PDF ---------- */
  var printBtn = document.getElementById('printBtn');
  if (printBtn) {
    printBtn.addEventListener('click', function () { window.print(); });
  }
})();
