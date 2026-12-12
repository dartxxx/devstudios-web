(function(){
  'use strict';

  function $(selector, root){ return (root || document).querySelector(selector); }
  function $all(selector, root){ return Array.prototype.slice.call((root || document).querySelectorAll(selector)); }
  function normalize(value){
    return String(value || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  }

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Scroll spy: mark the section represented by the current navigation item. */
  var navLinks = $all('.nav-links a[href^="#"]');
  var navTargets = [];
  navLinks.forEach(function(link){
    var id = link.getAttribute('href').slice(1);
    var target = id ? document.getElementById(id) : null;
    if (target && navTargets.indexOf(target) === -1) navTargets.push(target);
  });

  function setCurrentSection(id){
    navLinks.forEach(function(link){
      var active = link.getAttribute('href') === '#' + id;
      if (active) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
      link.classList.toggle('active', active);
    });
  }

  if (navTargets.length && 'IntersectionObserver' in window) {
    var spy = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (entry.isIntersecting) setCurrentSection(entry.target.id);
      });
    }, { rootMargin: '-30% 0px -55% 0px', threshold: 0 });
    navTargets.forEach(function(target){ spy.observe(target); });
  }

  /* Sector discovery: filter the real sector cards without changing their content. */
  var sectorInput = document.getElementById('sectorSearch');
  var sectorGrid = document.getElementById('sectorGrid');
  var sectorEmpty = document.getElementById('sectorEmpty');
  var sectorCards = sectorGrid ? $all('.sector', sectorGrid) : [];

  function filterSectors(){
    if (!sectorInput || !sectorGrid) return;
    var query = normalize(sectorInput.value.trim());
    var shown = 0;
    sectorCards.forEach(function(card){
      var match = !query || normalize(card.textContent).indexOf(query) !== -1;
      card.hidden = !match;
      if (match) shown += 1;
    });
    if (sectorEmpty) sectorEmpty.hidden = shown !== 0;
  }

  if (sectorInput) {
    sectorInput.addEventListener('input', filterSectors);
    sectorInput.addEventListener('search', filterSectors);
  }

  /* Pointer polish. The existing tilt handler remains responsible for transforms;
     these variables let the redesigned shadows respond without extra reflows. */
  if (!reduceMotion) {
    $all('.card, .sector, .stat, .metric, .mini, .step').forEach(function(el){
      el.addEventListener('pointermove', function(event){
        var rect = el.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var x = (event.clientX - rect.left) / rect.width;
        var y = (event.clientY - rect.top) / rect.height;
        el.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
        el.style.setProperty('--sx', (((x - .5) * 18)).toFixed(1) + 'px');
        el.style.setProperty('--sy', (((y - .5) * 18)).toFixed(1) + 'px');
      }, { passive: true });
      el.addEventListener('pointerleave', function(){
        el.style.setProperty('--sx', '0px');
        el.style.setProperty('--sy', '0px');
      }, { passive: true });
    });

    var heroVisual = $('.hero-visual');
    if (heroVisual) {
      heroVisual.addEventListener('pointermove', function(event){
        var rect = heroVisual.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        var x = (event.clientX - rect.left) / rect.width - .5;
        var y = (event.clientY - rect.top) / rect.height - .5;
        heroVisual.style.setProperty('--hero-ry', (x * 4).toFixed(2) + 'deg');
        heroVisual.style.setProperty('--hero-rx', (-y * 4).toFixed(2) + 'deg');
      }, { passive: true });
      heroVisual.addEventListener('pointerleave', function(){
        heroVisual.style.setProperty('--hero-ry', '0deg');
        heroVisual.style.setProperty('--hero-rx', '0deg');
      }, { passive: true });
    }
  }

  /* Keyboard support for the animated console scenario tabs. */
  var consoleTabs = $all('.console-tabs button[role="tab"], .console-tabs button');
  consoleTabs.forEach(function(tab, index){
    tab.addEventListener('keydown', function(event){
      var key = event.key;
      var nextIndex = null;
      if (key === 'ArrowRight' || key === 'ArrowDown') nextIndex = (index + 1) % consoleTabs.length;
      if (key === 'ArrowLeft' || key === 'ArrowUp') nextIndex = (index - 1 + consoleTabs.length) % consoleTabs.length;
      if (key === 'Home') nextIndex = 0;
      if (key === 'End') nextIndex = consoleTabs.length - 1;
      if (nextIndex === null) return;
      event.preventDefault();
      var next = consoleTabs[nextIndex];
      next.focus();
      next.click();
    });
  });
})();
