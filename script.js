/* ────── CONFIG ────── */
const RADIUS   = 148;   // px — item distance from wheel center (fits 380px wheel)
const NAV_DATA = [
  { route:'home',     angle:-60 },
  { route:'about',   angle:-20 },
  { route:'projects', angle: 20 },
  { route:'contact',  angle: 60 },
];

/* ────── STATE ────── */
const wheel    = document.getElementById('wheel');
const dots     = [...document.querySelectorAll('.nd')];
const pages    = [...document.querySelectorAll('.page')];

let currentRoute  = 'home';
let wheelRotation = 0;
let animating     = false;

/* ────── POSITION DOTS ON ARC ────── */
// Wheel is on the LEFT — active point is at 3-o'clock (right edge).
// Use +RADIUS so items sit on the RIGHT arc of the wheel (the visible side).
function positionDots(wRot) {
  dots.forEach(dot => {
    const A = parseFloat(dot.dataset.a);
    dot.style.transform =
      `translate(-50%, -50%) rotate(${A}deg) translateX(${RADIUS}px) rotate(${-A - wRot}deg)`;
  });
}
positionDots(0);

/* ────── EASING ────── */
function easeOutBack(t) {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
function easeInOut(t) {
  return t < 0.5 ? 2*t*t : -1 + (4 - 2*t)*t;
}

/* ────── ANIMATED WHEEL ROTATION + BULGE ────── */
function animateWheelTo(targetAngle, onDone) {
  if (animating) return;
  animating = true;

  const startAngle = wheelRotation;
  const DURATION   = 750; // ms
  let startTime    = null;

  function scaleCurve(t) {
    // bulge up at t≈0.35, back by t=1
    if (t < 0.35) return 1 + (0.055 * (t / 0.35));
    return 1 + 0.055 * (1 - easeInOut((t - 0.35) / 0.65));
  }

  function frame(now) {
    if (!startTime) startTime = now;
    const t  = Math.min((now - startTime) / DURATION, 1);
    const ea = easeOutBack(t);
    const angle = startAngle + (targetAngle - startAngle) * ea;
    const scale = scaleCurve(t);

    wheel.style.transform = `rotate(${angle}deg) scale(${scale})`;
    positionDots(angle);

    if (t < 1) {
      requestAnimationFrame(frame);
    } else {
      wheel.style.transform = `rotate(${targetAngle}deg) scale(1)`;
      positionDots(targetAngle);
      wheelRotation = targetAngle;
      animating = false;
      if (onDone) onDone();
    }
  }
  requestAnimationFrame(frame);
}

/* ────── PAGE TRANSITION ────── */
function showPage(route) {
  // exit current
  pages.forEach(p => {
    if (p.classList.contains('active')) {
      p.classList.add('exit-left');
      p.classList.remove('active');
      setTimeout(() => p.classList.remove('exit-left'), 520);
    }
  });
  // enter new
  setTimeout(() => {
    const next = document.getElementById('pg-' + route);
    if (next) next.classList.add('active');
  }, 80);
}

/* ────── NAVIGATE ────── */
function navigateTo(route) {
  if (route === currentRoute || animating) return;

  const target = NAV_DATA.find(n => n.route === route);
  if (!target) return;

  // The target dot's angle A should come to 0° (3-o'clock, rightmost = visible edge).
  // So we need wheelRotation = -A.
  const newAngle = -target.angle;

  // Update active dot
  dots.forEach(d => d.classList.toggle('active', d.dataset.route === route));

  // Animate wheel with bulge
  animateWheelTo(newAngle);

  // Transition page
  showPage(route);
  currentRoute = route;

  // Update hash
  history.pushState({ route }, '', '#' + route);
}

/* ────── EVENT LISTENERS ────── */
dots.forEach(dot => {
  dot.addEventListener('click', () => navigateTo(dot.dataset.route));
});

// Page content buttons with data-route
document.querySelectorAll('[data-route]:not(.nd)').forEach(btn => {
  btn.addEventListener('click', () => navigateTo(btn.dataset.route));
});

// Back/forward
window.addEventListener('popstate', e => {
  const r = (e.state && e.state.route) || location.hash.replace('#','') || 'home';
  navigateTo(r);
});

// Contact form
document.getElementById('cform').addEventListener('submit', e => {
  e.preventDefault();
  alert('Message sent! (Attach a backend like Node.js + Nodemailer to make this real)');
});

/* ────── PARTICLE CANVAS ────── */
(function() {
  const canvas = document.createElement('canvas');
  canvas.id = 'bg-canvas';
  canvas.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;opacity:0.45';
  document.body.prepend(canvas);
  const ctx = canvas.getContext('2d');

  let W, H, pts = [];

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  function mkPt() {
    return {
      x: Math.random() * W,
      y: Math.random() * H,
      r: Math.random() * 1.2 + 0.3,
      vx: (Math.random() - 0.5) * 0.18,
      vy: (Math.random() - 0.5) * 0.18,
      a: Math.random(),
      da: (Math.random() - 0.5) * 0.008,
    };
  }

  for (let i = 0; i < 90; i++) pts.push(mkPt());

  function draw() {
    ctx.clearRect(0, 0, W, H);
    pts.forEach(p => {
      p.x += p.vx; p.y += p.vy; p.a += p.da;
      if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
      if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
      if (p.a < 0) p.da = Math.abs(p.da);
      if (p.a > 1) p.da = -Math.abs(p.da);
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(0,245,160,${p.a * 0.6})`;
      ctx.fill();
    });

    // connect nearby dots
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x, dy = pts[i].y - pts[j].y;
        const d  = Math.sqrt(dx*dx + dy*dy);
        if (d < 100) {
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = `rgba(0,245,160,${0.06 * (1 - d/100)})`;
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
})();

/* ────── INITIAL HASH ────── */
const initRoute = location.hash.replace('#','') || 'home';
if (initRoute !== 'home') navigateTo(initRoute);