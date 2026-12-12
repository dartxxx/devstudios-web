(function(){
  'use strict';

  var canvas = document.getElementById('digitalLife');
  if (!canvas) return;

  var ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var PARTICLE_COUNT = 2500;
  var TAU = Math.PI * 2;
  var palette = ['#22D3EE', '#34D399', '#A78BFA', '#F5B93F', '#F4F4F4'];
  var particles = [];
  var currentForm = 'attractor';
  var pointer = { x: 0, y: 0 };
  var shock = 0;
  var paused = reduceMotion;
  var frameRequest = null;
  var lastFrame = null;
  var started = (window.performance && performance.now) ? performance.now() : Date.now();
  var render2K = false;
  var width = 1;
  var height = 1;

  function clamp(value, min, max){ return Math.max(min, Math.min(max, value)); }
  function random(){ return Math.random(); }

  function fibonacciSphere(count, radius){
    var points = [];
    var golden = Math.PI * (3 - Math.sqrt(5));
    for (var i = 0; i < count; i++) {
      var y = 1 - (i / Math.max(count - 1, 1)) * 2;
      var ring = Math.sqrt(Math.max(0, 1 - y * y));
      var theta = golden * i;
      points.push({ x: Math.cos(theta) * ring * radius, y: y * radius, z: Math.sin(theta) * ring * radius });
    }
    return points;
  }

  function lorenzAttractor(count){
    var points = [];
    var x = .1, y = 0, z = 0;
    var dt = .006;
    var maxIterations = count * 24 + 240;
    for (var i = 0; i < maxIterations && points.length < count; i++) {
      var dx = 10 * (y - x);
      var dy = x * (28 - z) - y;
      var dz = x * y - (8 / 3) * z;
      x += dx * dt;
      y += dy * dt;
      z += dz * dt;
      if (i > 120) points.push({ x: x, y: y - 24, z: z - 24 });
    }
    while (points.length < count) points.push(points[points.length % Math.max(points.length, 1)] || { x: 0, y: 0, z: 0 });

    var min = { x: Infinity, y: Infinity, z: Infinity };
    var max = { x: -Infinity, y: -Infinity, z: -Infinity };
    points.forEach(function(point){
      min.x = Math.min(min.x, point.x); min.y = Math.min(min.y, point.y); min.z = Math.min(min.z, point.z);
      max.x = Math.max(max.x, point.x); max.y = Math.max(max.y, point.y); max.z = Math.max(max.z, point.z);
    });
    var center = { x: (min.x + max.x) / 2, y: (min.y + max.y) / 2, z: (min.z + max.z) / 2 };
    var range = Math.max(max.x - min.x, max.y - min.y, max.z - min.z, .001);
    var scale = 1.75 / range;
    return points.slice(0, count).map(function(point){
      return { x: (point.x - center.x) * scale, y: (point.y - center.y) * scale, z: (point.z - center.z) * scale };
    });
  }

  function vortexRing(count){
    var points = [];
    var major = 1.02;
    var minor = .32;
    var p = 3;
    var q = 5;
    for (var i = 0; i < count; i++) {
      var angle = (i / count) * TAU;
      var qa = q * angle;
      var pa = p * angle;
      var ring = major + minor * Math.cos(qa);
      points.push({
        x: ring * Math.cos(pa),
        y: minor * Math.sin(qa),
        z: ring * Math.sin(pa)
      });
    }
    return points;
  }

  var FORMS = {
    attractor: lorenzAttractor(PARTICLE_COUNT),
    'pressure-sphere': fibonacciSphere(PARTICLE_COUNT, 1.18),
    'vortex-ring': vortexRing(PARTICLE_COUNT)
  };
  var MODE_LABELS = { attractor: 'ATTRACTOR', 'pressure-sphere': 'PRESSURE SPHERE', 'vortex-ring': 'VORTEX RING' };

  for (var i = 0; i < PARTICLE_COUNT; i++) {
    var score = i / (PARTICLE_COUNT - 1);
    var initial = FORMS.attractor[i];
    particles.push({
      x: (random() - .5) * 3.2,
      y: (random() - .5) * 3.2,
      z: (random() - .5) * 3.2,
      vx: 0,
      vy: 0,
      vz: 0,
      score: score,
      seed: random() * TAU,
      size: .75 + random() * 1.25,
      color: palette[Math.min(palette.length - 1, Math.floor(score * palette.length))],
      targetOffset: (random() - .5) * .012,
      initialX: initial.x,
      initialY: initial.y,
      initialZ: initial.z
    });
  }

  function resize(){
    var rect = canvas.getBoundingClientRect();
    width = Math.max(1, rect.width || 1);
    height = Math.max(1, rect.height || 1);

    var pixelWidth;
    var pixelHeight;
    var scaleX;
    var scaleY;
    if (render2K) {
      pixelWidth = 2560;
      pixelHeight = 1440;
      scaleX = pixelWidth / width;
      scaleY = pixelHeight / height;
    } else {
      var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      pixelWidth = Math.max(1, Math.round(width * dpr));
      pixelHeight = Math.max(1, Math.round(height * dpr));
      scaleX = dpr;
      scaleY = dpr;
    }

    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(scaleX, 0, 0, scaleY, 0, 0);
    canvas.dataset.outputResolution = pixelWidth + 'x' + pixelHeight;
  }

  function update(dt, time){
    var targets = FORMS[currentForm] || FORMS.attractor;
    var attraction = 4.2;
    var damping = 3.4;
    var burst = shock;
    shock *= Math.pow(.88, dt * 60);

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var target = targets[i % targets.length];
      var waveX = Math.sin(time * .85 + p.seed) * .14 + p.targetOffset;
      var waveY = Math.cos(time * .78 + p.seed) * .12;
      var waveZ = Math.sin(time * .70 + p.seed * 1.3) * .12;
      var targetX = target.x + waveX + pointer.x * .30 + Math.sin(time * 1.3 + p.seed) * burst * .35;
      var targetY = target.y + waveY + pointer.y * .30 + Math.cos(time * 1.25 + p.seed) * burst * .35;
      var targetZ = target.z + waveZ + Math.sin(p.seed + time * 1.15) * burst * .28;

      var accelX = (targetX - p.x) * attraction - p.vx * damping;
      var accelY = (targetY - p.y) * attraction - p.vy * damping;
      var accelZ = (targetZ - p.z) * attraction - p.vz * damping;

      p.vx += accelX * dt;
      p.vy += accelY * dt;
      p.vz += accelZ * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
    }
  }

  function draw(time){
    resize();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#181818';
    ctx.fillRect(0, 0, width, height);

    // Faint instrumentation grid.
    ctx.strokeStyle = 'rgba(155,155,155,.10)';
    ctx.lineWidth = 1;
    for (var gx = 24; gx < width; gx += 32) {
      ctx.beginPath(); ctx.moveTo(gx, 0); ctx.lineTo(gx, height); ctx.stroke();
    }
    for (var gy = 24; gy < height; gy += 32) {
      ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(width, gy); ctx.stroke();
    }

    var projected = [];
    var rotation = time * .22;
    var cosRotation = Math.cos(rotation);
    var sinRotation = Math.sin(rotation);
    var tilt = .38 + pointer.y * .06;
    var cosTilt = Math.cos(tilt);
    var sinTilt = Math.sin(tilt);
    var camera = 3.25;
    var halfWidth = width / 2;
    var halfHeight = height / 2;
    var spreadX = width * .42;
    var spreadY = height * .42;

    for (var i = 0; i < particles.length; i++) {
      var p = particles[i];
      var x1 = p.x * cosRotation + p.z * sinRotation;
      var z1 = -p.x * sinRotation + p.z * cosRotation;
      var y1 = p.y;
      var y2 = y1 * cosTilt - z1 * sinTilt;
      var z2 = y1 * sinTilt + z1 * cosTilt;
      var depth = Math.max(.45, camera + z2);
      var factor = 1.55 / depth;
      var screenX = halfWidth + x1 * factor * spreadX + pointer.x * 4;
      var screenY = halfHeight + y2 * factor * spreadY + pointer.y * 4;
      var radius = clamp(p.size * factor * 1.9, .5, 3.4);
      var alpha = clamp(1.1 - depth * .12, .24, .9);
      projected.push({ x: screenX, y: screenY, z: z2, radius: radius, alpha: alpha, color: p.color, score: p.score });
    }

    projected.sort(function(a, b){ return a.z - b.z; });

    ctx.globalCompositeOperation = 'lighter';
    for (var j = 0; j < projected.length; j++) {
      var item = projected[j];
      if (item.x < -12 || item.x > width + 12 || item.y < -12 || item.y > height + 12) continue;
      ctx.fillStyle = item.color;
      ctx.globalAlpha = item.alpha * .22;
      ctx.beginPath(); ctx.arc(item.x, item.y, item.radius * 3, 0, TAU); ctx.fill();
      ctx.globalAlpha = item.alpha;
      ctx.beginPath(); ctx.arc(item.x, item.y, item.radius, 0, TAU); ctx.fill();
    }

    // Score ladder: active bands move with the current swarm shape.
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = .85;
    var ladderX = Math.max(16, width - 22);
    var ladderTop = 24;
    var ladderHeight = Math.max(24, height - 48);
    var bands = 18;
    var activeBand = Math.floor((.5 + Math.sin(time * .35) * .25 + currentForm.length * .02) * bands) % bands;
    for (var band = 0; band < bands; band++) {
      var bandHeight = ladderHeight / bands;
      ctx.fillStyle = band === activeBand ? '#22D3EE' : (band % 3 === 0 ? '#313131' : '#272727');
      ctx.fillRect(ladderX, ladderTop + band * bandHeight + 1, 4, Math.max(1, bandHeight - 2));
    }
    ctx.globalAlpha = 1;
  }

  function renderOnce(){ resize(); draw(0); }

  function loop(time){
    var dt = lastFrame === null ? .016 : clamp((time - lastFrame) / 1000, 0, .033);
    lastFrame = time;
    var elapsed = (time - started) / 1000;
    update(dt, elapsed);
    draw(elapsed);
    frameRequest = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointermove', function(event){
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1);
    pointer.y = clamp(1 - ((event.clientY - rect.top) / rect.height) * 2, -1, 1);
    if (reduceMotion || paused) renderOnce();
  }, { passive: true });

  canvas.addEventListener('pointerleave', function(){
    pointer.x = 0; pointer.y = 0;
    if (reduceMotion || paused) renderOnce();
  }, { passive: true });

  canvas.addEventListener('pointerdown', function(){
    shock = 1;
    if (reduceMotion || paused) renderOnce();
  }, { passive: true });

  window.addEventListener('resize', function(){
    if (reduceMotion || paused) renderOnce();
  }, { passive: true });

  var modeButtons = Array.prototype.slice.call(document.querySelectorAll('.visual-modes button[data-mode]'));
  var status = document.querySelector('.hero-visual .visual-status');
  modeButtons.forEach(function(button){
    button.addEventListener('click', function(){
      currentForm = button.getAttribute('data-mode') || 'attractor';
      modeButtons.forEach(function(other){ other.setAttribute('aria-pressed', other === button ? 'true' : 'false'); });
      if (status) status.textContent = 'FORM · ' + (MODE_LABELS[currentForm] || 'ATTRACTOR');
      shock = .45;
      if (reduceMotion || paused) renderOnce();
    });
  });

  var motionToggle = document.getElementById('motionToggle');
  if (motionToggle) {
    motionToggle.textContent = paused ? 'Reproducir' : 'Pausar';
    motionToggle.addEventListener('click', function(){
      paused = !paused;
      motionToggle.textContent = paused ? 'Reproducir' : 'Pausar';
      if (paused) {
        if (frameRequest) cancelAnimationFrame(frameRequest);
        frameRequest = null;
        lastFrame = null;
      } else if (!frameRequest) {
        lastFrame = null;
        frameRequest = requestAnimationFrame(loop);
      }
    });
  }

  var heroVisual = document.querySelector('.hero-visual');
  var fullscreenToggle = document.getElementById('fullscreenToggle');
  var render2kToggle = document.getElementById('render2kToggle');

  function refreshRendering(){
    resize();
    if (paused) renderOnce();
  }

  if (fullscreenToggle && heroVisual) {
    fullscreenToggle.addEventListener('click', function(){
      if (document.fullscreenElement) {
        if (document.exitFullscreen) document.exitFullscreen().catch(function(){});
      } else if (heroVisual.requestFullscreen) {
        heroVisual.requestFullscreen().catch(function(){});
      }
    });
  }

  document.addEventListener('fullscreenchange', function(){
    var active = document.fullscreenElement === heroVisual || document.fullscreenElement === canvas;
    if (fullscreenToggle) {
      fullscreenToggle.textContent = active ? 'Salir de pantalla completa' : 'Pantalla completa';
      fullscreenToggle.setAttribute('aria-pressed', active ? 'true' : 'false');
    }
    refreshRendering();
  });

  if (render2kToggle) {
    render2kToggle.addEventListener('click', function(){
      render2K = !render2K;
      render2kToggle.setAttribute('aria-pressed', render2K ? 'true' : 'false');
      refreshRendering();
    });
  }

  canvas.dataset.renderer = 'order-swarm-2500-particles';
  canvas.dataset.forms = Object.keys(FORMS).join(',');
  canvas.dataset.particleCount = String(PARTICLE_COUNT);
  resize();

  if (paused) {
    renderOnce();
  } else {
    frameRequest = requestAnimationFrame(loop);
  }
})();
