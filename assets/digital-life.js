(function(){
  'use strict';

  var canvas = document.getElementById('digitalLife');
  if (!canvas) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = canvas.getContext('webgl', { antialias: true, alpha: false, powerPreference: 'low-power' }) ||
           canvas.getContext('experimental-webgl', { antialias: true, alpha: false });

  if (!gl) {
    canvas.classList.add('no-webgl');
    return;
  }

  var vertexSource = [
    'attribute vec2 a_position;',
    'void main(){ gl_Position = vec4(a_position, 0.0, 1.0); }'
  ].join('\n');

  var fragmentSource = `
    precision mediump float;
    uniform vec2 u_resolution;
    uniform float u_time;
    uniform vec2 u_pointer;
    uniform int u_mode;

    float sdSphere(vec3 p, float r){ return length(p) - r; }

    float scene(vec3 p){
      float t = u_time;
      vec3 a = vec3(sin(t * .55) * 1.05, .12 + sin(t * .8) * .12, -.1);
      vec3 b = vec3(cos(t * .4) * 1.25, -.05, .45);
      vec3 c = vec3(-.7, .45 + .2 * sin(t * .7), -.45);
      float s1 = sdSphere(p - a, .42);
      float s2 = sdSphere(p - b, .32);
      float s3 = sdSphere(p - c, .28);
      float floorY = p.y + .72;
      float d = min(min(s1, s2), s3);
      return min(d, floorY);
    }

    vec3 normalAt(vec3 p){
      vec2 e = vec2(.001, 0.0);
      return normalize(vec3(
        scene(p + e.xyy) - scene(p - e.xyy),
        scene(p + e.yxy) - scene(p - e.yxy),
        scene(p + e.yyx) - scene(p - e.yyx)
      ));
    }

    float raymarch(vec3 ro, vec3 rd, float maxDist, out vec3 hitPos, out vec3 hitNormal){
      float t = 0.0;
      for (int i = 0; i < 72; i++) {
        vec3 p = ro + rd * t;
        float d = scene(p);
        if (d < .001) {
          hitPos = p;
          hitNormal = normalAt(p);
          return t;
        }
        t += d;
        if (t > maxDist) break;
      }
      return -1.0;
    }

    float shadow(vec3 ro, vec3 rd, float maxDist){
      float t = .01;
      for (int i = 0; i < 24; i++) {
        float d = scene(ro + rd * t);
        if (d < .001) return .25;
        t += d;
        if (t > maxDist) break;
      }
      return 1.0;
    }

    float sdSegment(vec2 p, vec2 a, vec2 b){
      vec2 pa = p - a;
      vec2 ba = b - a;
      float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
      return length(pa - ba * h);
    }

    vec3 neuralScene(vec2 p, float t){
      vec3 col = vec3(.008, .012, .024);
      p -= u_pointer * .07;
      for (int i = 0; i < 14; i++) {
        float fi = float(i);
        float a = fi * .732 + t * .12;
        float r = .28 + .14 * sin(fi * 1.3 + t * .35);
        vec2 n = vec2(cos(a), sin(a)) * r + vec2(sin(t * .4 + fi * .7), cos(t * .33 + fi * .6)) * .05;
        float pulse = .5 + .5 * sin(t * 2.2 + fi * .9);
        float d = length(p - n);
        col += vec3(.12, .78, 1.0) * smoothstep(.028, .008, d) * (.45 + .55 * pulse);

        float a2 = a + .732;
        float r2 = .28 + .14 * sin((fi + 1.0) * 1.3 + t * .35);
        vec2 n2 = vec2(cos(a2), sin(a2)) * r2 + vec2(sin(t * .4 + (fi + 1.0) * .7), cos(t * .33 + (fi + 1.0) * .6)) * .05;
        float conn = 1.0 - smoothstep(.003, .012, sdSegment(p, n, n2));
        float active = .5 + .5 * sin(t * 1.8 + fi);
        col += vec3(.35, .4, 1.0) * conn * .18 * active;
      }
      col += vec3(.02, .08, .12) * clamp(1.0 - length(p), 0.0, 1.0);
      return col;
    }

    vec3 digitalLife(vec2 p, float t){
      vec3 col = vec3(.006, .012, .018);
      p -= u_pointer * .05;
      for (int i = 0; i < 32; i++) {
        float fi = float(i);
        float seedA = fract(sin(fi * 12.9898) * 43758.5453);
        float seedB = fract(sin(fi * 78.233) * 43758.5453);
        float speed = .04 + .04 * sin(fi * 5.17);
        vec2 n = vec2(fract(seedA + t * speed), fract(seedB + t * speed * .7)) * 1.8 - .9;
        float pulse = .5 + .5 * sin(t * 3.0 + fi * .4);
        float d = length(p - n);
        float spark = smoothstep(.032, .006, d);
        vec3 hue = mix(vec3(.18, 1.0, .68), vec3(.12, .72, 1.0), seedA);
        col += hue * spark * (.35 + .65 * pulse);
        col += hue * .08 * (1.0 - smoothstep(.003, .018, sdSegment(p, n, n + vec2(.05, .04) * sin(t + fi)))) * pulse;
      }
      col += vec3(.01, .04, .05) * clamp(1.0 - length(p), 0.0, 1.0);
      return col;
    }

    void main(){
      vec2 uv = (gl_FragCoord.xy - .5 * u_resolution) / max(min(u_resolution.x, u_resolution.y), 1.0);
      float t = u_time;

      if (u_mode == 1) {
        gl_FragColor = vec4(neuralScene(uv * 1.45, t), 1.0);
        return;
      }
      if (u_mode == 2) {
        gl_FragColor = vec4(digitalLife(uv * 1.45, t), 1.0);
        return;
      }

      vec3 ro = vec3(0.0, .35, 3.2);
      vec3 rd = normalize(vec3(uv + u_pointer * .045 + vec2(0.0, -.03), -1.65));
      vec3 pos = vec3(0.0);
      vec3 normal = vec3(0.0);
      float hit = raymarch(ro, rd, 9.0, pos, normal);

      vec3 col = vec3(.008, .012, .022);
      float vignette = clamp(1.0 - length(uv) * .42, 0.0, 1.0);
      col += vec3(.02, .04, .08) * vignette;

      if (hit > 0.0) {
        vec3 lightPos = vec3(2.0 + sin(t * .4), 3.0, 2.0);
        vec3 lightDir = normalize(lightPos - pos);
        float diff = max(dot(normal, lightDir), 0.0);
        float sh = shadow(pos + normal * .01, lightDir, 5.0);
        float fresnel = pow(1.0 - max(dot(normal, -rd), 0.0), 3.0);
        float pulse = .5 + .5 * sin(t * 1.7 + pos.x * 3.0 + pos.y * 2.0);

        bool checkerFloor = abs(pos.y + .72) < .01;
        vec3 base = vec3(.12, .72, 1.0);
        if (checkerFloor) {
          float checker = mod(floor(pos.x) + floor(pos.z), 2.0);
          base = mix(vec3(.12, .13, .16), vec3(.24, .25, .30), checker);
        } else {
          base = mix(vec3(.08, .7, 1.0), vec3(.42, .32, 1.0), pulse * .35 + pos.x * .08);
        }

        vec3 ambient = base * .16;
        vec3 direct = base * diff * sh * .82;
        vec3 rim = vec3(.22, .8, 1.0) * fresnel * .5;

        vec3 reflDir = reflect(rd, normal);
        vec3 reflPos = vec3(0.0);
        vec3 reflNormal = vec3(0.0);
        float reflHit = raymarch(pos + normal * .01, reflDir, 5.0, reflPos, reflNormal);
        vec3 reflColor = reflHit > 0.0 ? mix(vec3(.12, .2, .3), vec3(.3, .5, .8), .5 + .5 * sin(reflPos.x + t * .3)) : vec3(.04, .07, .12);
        vec3 reflection = reflColor * (.12 + .38 * fresnel);

        col = ambient + direct + rim + reflection;
        col += vec3(.08, .55, .8) * .08 * pulse;
      }

      col = col / (col + vec3(1.0));
      col = pow(col, vec3(.92));
      gl_FragColor = vec4(col, 1.0);
    }
  `;

  function compile(type, source){
    var shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      if (window.console && console.warn) console.warn(gl.getShaderInfoLog(shader));
      gl.deleteShader(shader);
      return null;
    }
    return shader;
  }

  var vertexShader = compile(gl.VERTEX_SHADER, vertexSource);
  var fragmentShader = compile(gl.FRAGMENT_SHADER, fragmentSource);
  if (!vertexShader || !fragmentShader) {
    canvas.classList.add('no-webgl');
    return;
  }

  var program = gl.createProgram();
  gl.attachShader(program, vertexShader);
  gl.attachShader(program, fragmentShader);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    if (window.console && console.warn) console.warn(gl.getProgramInfoLog(program));
    canvas.classList.add('no-webgl');
    return;
  }

  gl.useProgram(program);

  var buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([
    -1, -1,  1, -1, -1,  1,
    -1,  1,  1, -1,  1,  1
  ]), gl.STATIC_DRAW);

  var positionLocation = gl.getAttribLocation(program, 'a_position');
  gl.enableVertexAttribArray(positionLocation);
  gl.vertexAttribPointer(positionLocation, 2, gl.FLOAT, false, 0, 0);

  var resolutionLocation = gl.getUniformLocation(program, 'u_resolution');
  var timeLocation = gl.getUniformLocation(program, 'u_time');
  var pointerLocation = gl.getUniformLocation(program, 'u_pointer');
  var modeLocation = gl.getUniformLocation(program, 'u_mode');

  var pointer = { x: 0, y: 0 };
  var currentMode = 0;
  var started = (window.performance && performance.now) ? performance.now() : Date.now();
  var frameRequest = null;

  function resize(){
    var rect = canvas.getBoundingClientRect();
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var width = Math.max(1, Math.round(rect.width * dpr));
    var height = Math.max(1, Math.round(rect.height * dpr));
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(resolutionLocation, canvas.width, canvas.height);
  }

  function render(time){
    resize();
    var seconds = reduceMotion ? 0 : ((time == null ? started : time) - started) / 1000;
    gl.uniform1f(timeLocation, seconds);
    gl.uniform2f(pointerLocation, pointer.x, pointer.y);
    gl.uniform1i(modeLocation, currentMode);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }

  function renderOnce(){ render(started); }

  function loop(time){
    render(time);
    frameRequest = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointermove', function(event){
    var rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = 1 - ((event.clientY - rect.top) / rect.height) * 2;
    if (reduceMotion) renderOnce();
  }, { passive: true });

  canvas.addEventListener('pointerleave', function(){
    pointer.x = 0;
    pointer.y = 0;
    if (reduceMotion) renderOnce();
  }, { passive: true });

  window.addEventListener('resize', function(){
    if (reduceMotion) renderOnce();
  }, { passive: true });

  var modeButtons = Array.prototype.slice.call(document.querySelectorAll('.visual-modes button[data-mode]'));
  var modeNames = { ray: 'Ray tracing', neural: 'Red neural', life: 'Vida digital' };
  var modeMap = { ray: 0, neural: 1, life: 2 };
  var status = document.querySelector('.hero-visual .visual-status');

  modeButtons.forEach(function(button){
    button.addEventListener('click', function(){
      var mode = button.getAttribute('data-mode') || 'ray';
      currentMode = modeMap[mode] || 0;
      modeButtons.forEach(function(other){
        other.setAttribute('aria-pressed', other === button ? 'true' : 'false');
      });
      if (status) status.textContent = modeNames[mode] || 'Ray tracing';
      if (reduceMotion) renderOnce();
    });
  });

  canvas.dataset.renderer = 'webgl-raytracing-neural-digital-life';
  resize();

  if (reduceMotion) {
    renderOnce();
  } else {
    frameRequest = requestAnimationFrame(loop);
  }
})();
