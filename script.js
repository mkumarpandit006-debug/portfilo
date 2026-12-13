/* =====================================================
   script.js  -  the behavior of the portfolio
   1) sections fade in when you scroll to them
   2) top progress line and menu highlighting
   3) the 3D animated background (uses Three.js)
   ===================================================== */

(function() {
  var rv = document.querySelectorAll('.rv');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function(es) {
      es.forEach(function(e) {
        if (e.isIntersecting) {
          e.target.classList.add('in');
          io.unobserve(e.target)
        }
      })
    }, {
      threshold: .12
    });
    rv.forEach(function(el) {
      io.observe(el)
    });
  } else rv.forEach(function(el) {
    el.classList.add('in')
  });

  var links = document.querySelectorAll('nav a'),
    secs = [].map.call(links, function(a) {
      return document.querySelector(a.getAttribute('href'))
    });
  var prog = document.getElementById('prog'),
    pr = 0;

  function onScroll() {
    var d = document.documentElement.scrollHeight - innerHeight;
    pr = d > 0 ? scrollY / d : 0;
    prog.style.width = (pr * 100) + '%';
    var cur = -1;
    secs.forEach(function(s, i) {
      if (s && s.getBoundingClientRect().top < innerHeight * .4) cur = i
    });
    links.forEach(function(a, i) {
      a.classList.toggle('on', i === cur)
    });
  }
  addEventListener('scroll', onScroll, {
    passive: true
  });
  onScroll();

  var mx = 0,
    my = 0;
  addEventListener('pointermove', function(e) {
    mx = e.clientX / innerWidth - .5;
    my = e.clientY / innerHeight - .5;
  });

  /* 3D constellation background */
  var cv = document.getElementById('bg');
  if (!window.THREE) return;
  var renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: cv,
      alpha: true,
      antialias: true
    })
  } catch (e) {
    return
  }
  renderer.setClearColor(0x000000, 0);
  var still = matchMedia('(prefers-reduced-motion: reduce)').matches,
    small = innerWidth < 700;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  var scene = new THREE.Scene(),
    cam = new THREE.PerspectiveCamera(60, 1, .1, 300);
  cam.position.z = 42;
  var t0 = document.createElement('canvas');
  t0.width = t0.height = 64;
  var x0 = t0.getContext('2d'),
    gr = x0.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(.3, 'rgba(255,255,255,.55)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x0.fillStyle = gr;
  x0.fillRect(0, 0, 64, 64);
  var tex = new THREE.CanvasTexture(t0);
  var N = small ? 55 : 110,
    BX = 50,
    BY = 30,
    BZ = 18,
    P = new Float32Array(N * 3),
    V = new Float32Array(N * 3),
    C = new Float32Array(N * 3),
    i, col = [new THREE.Color(0x4f8cff), new THREE.Color(0x2dd4bf), new THREE.Color(0xdbe6ff)];
  for (i = 0; i < N; i++) {
    P[i * 3] = (Math.random() * 2 - 1) * BX;
    P[i * 3 + 1] = (Math.random() * 2 - 1) * BY;
    P[i * 3 + 2] = (Math.random() * 2 - 1) * BZ;
    V[i * 3] = (Math.random() - .5) * .03;
    V[i * 3 + 1] = (Math.random() - .5) * .03;
    V[i * 3 + 2] = (Math.random() - .5) * .02;
    var c = col[i % 3];
    C[i * 3] = c.r;
    C[i * 3 + 1] = c.g;
    C[i * 3 + 2] = c.b;
  }
  var pg = new THREE.BufferGeometry();
  pg.setAttribute('position', new THREE.BufferAttribute(P, 3));
  pg.setAttribute('color', new THREE.BufferAttribute(C, 3));
  var dots = new THREE.Points(pg, new THREE.PointsMaterial({
    map: tex,
    size: 1.6,
    vertexColors: true,
    transparent: true,
    opacity: .95,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  var MAXS = N * 7,
    L = new Float32Array(MAXS * 6),
    lg = new THREE.BufferGeometry();
  lg.setAttribute('position', new THREE.BufferAttribute(L, 3));
  lg.setDrawRange(0, 0);
  var lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({
    color: 0x5b8dff,
    transparent: true,
    opacity: .32,
    depthWrite: false,
    blending: THREE.AdditiveBlending
  }));
  var ring = new THREE.Mesh(new THREE.TorusGeometry(15, .12, 8, 120), new THREE.MeshBasicMaterial({
    color: 0x2dd4bf,
    transparent: true,
    opacity: .22
  }));
  ring.position.set(24, 4, -14);
  var ico = new THREE.Mesh(new THREE.IcosahedronGeometry(9, 1), new THREE.MeshBasicMaterial({
    color: 0x4f8cff,
    wireframe: true,
    transparent: true,
    opacity: .14
  }));
  ico.position.set(-26, -6, -16);
  var world = new THREE.Group();
  world.add(dots);
  world.add(lines);
  world.add(ring);
  world.add(ico);
  scene.add(world);
  var D2 = 15 * 15;

  function step(move) {
    var a, b, n = 0,
      dx, dy, dz;
    if (move)
      for (a = 0; a < N; a++) {
        for (b = 0; b < 3; b++) {
          P[a * 3 + b] += V[a * 3 + b];
          var lim = b === 0 ? BX : b === 1 ? BY : BZ;
          if (P[a * 3 + b] > lim || P[a * 3 + b] < -lim) V[a * 3 + b] *= -1
        }
      }
    for (a = 0; a < N && n < MAXS; a++)
      for (b = a + 1; b < N && n < MAXS; b++) {
        dx = P[a * 3] - P[b * 3];
        dy = P[a * 3 + 1] - P[b * 3 + 1];
        dz = P[a * 3 + 2] - P[b * 3 + 2];
        if (dx * dx + dy * dy + dz * dz < D2) {
          var o = n * 6;
          L[o] = P[a * 3];
          L[o + 1] = P[a * 3 + 1];
          L[o + 2] = P[a * 3 + 2];
          L[o + 3] = P[b * 3];
          L[o + 4] = P[b * 3 + 1];
          L[o + 5] = P[b * 3 + 2];
          n++
        }
      }
    lg.setDrawRange(0, n * 2);
    lg.attributes.position.needsUpdate = true;
    pg.attributes.position.needsUpdate = true;
  }

  function size() {
    var w = innerWidth,
      h = innerHeight;
    renderer.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix()
  }

  function draw() {
    world.rotation.y += (mx * .25 - world.rotation.y) * .04;
    world.rotation.x += (my * .15 - world.rotation.x) * .04;
    world.position.y = pr * 18;
    cam.position.x += (mx * 5 - cam.position.x) * .05;
    cam.lookAt(0, 0, 0);
    renderer.render(scene, cam);
  }
  addEventListener('resize', size);

  function loop() {
    step(true);
    ring.rotation.x += .003;
    ring.rotation.y += .002;
    ico.rotation.y += .002;
    ico.rotation.x += .0012;
    draw();
    requestAnimationFrame(loop)
  }
  size();
  if (still) {
    step(false);
    draw();
    addEventListener('scroll', draw, {
      passive: true
    })
  } else loop();
})();
