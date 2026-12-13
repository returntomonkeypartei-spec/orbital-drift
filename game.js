/* Hyper Strike — car soccer in the browser (Three.js) */
import * as THREE from './lib/three.module.min.js';

// ---------- constants ----------
const ARENA = 40;            // half-size
const CAR_LIMIT = 38;        // car wall limit
const GOAL_HALF = 12;        // goal mouth half-width
const GOAL_H = 12;           // goal mouth height
const BALL_R = 1.5;
const CAR_R = 3.2;          // car bounding radius
const GRAVITY_CAR = 38;
const GRAVITY_BALL = 26;
const MATCH_TIME = 180;

// ---------- renderer / scene ----------
const canvas = document.getElementById('c');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x05070d);
scene.fog = new THREE.Fog(0x05070d, 120, 320);
const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 600);

function resize() {
  renderer.setSize(innerWidth, innerHeight, false);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
}
addEventListener('resize', resize); resize();

// lights
scene.add(new THREE.HemisphereLight(0x334466, 0x0a0c14, 0.9));
for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
  const light = new THREE.PointLight(0xbfd4ff, 600, 220, 1.8);
  light.position.set(sx * 55, 55, sz * 55);
  scene.add(light);
  const pole = new THREE.Mesh(
    new THREE.BoxGeometry(1.5, 55, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x1a2030, emissive: 0x223355, emissiveIntensity: .4 }));
  pole.position.set(sx * 55, 27.5, sz * 55);
  scene.add(pole);
  const head = new THREE.Mesh(
    new THREE.BoxGeometry(5, 2.5, 5),
    new THREE.MeshStandardMaterial({ color: 0x11131c, emissive: 0xfff6cc, emissiveIntensity: 2.2 }));
  head.position.set(sx * 55, 55, sz * 55); head.lookAt(0, 0, 0);
  scene.add(head);
}

// stars
{
  const n = 900, pos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    const v = new THREE.Vector3().randomDirection().multiplyScalar(380 + Math.random() * 80);
    pos.set([v.x, Math.abs(v.y), v.z], i * 3);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xcfd8ff, size: 1.6, sizeAttenuation: true, transparent: true, opacity: .8 })));
}

// floor
{
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2, ARENA * 2),
    new THREE.MeshStandardMaterial({ color: 0x101527, roughness: .95, metalness: .1 }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  const grid = new THREE.GridHelper(ARENA * 2, 40, 0x24305c, 0x1a2240);
  grid.position.y = 0.02; scene.add(grid);
  // center circle + half lines
  const cm = new THREE.MeshBasicMaterial({ color: 0x3a4a80, transparent: true, opacity: .8 });
  const ring = new THREE.Mesh(new THREE.RingGeometry(10.6, 11, 64), cm);
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; scene.add(ring);
  const line = new THREE.Mesh(new THREE.PlaneGeometry(ARENA * 2, 0.6), cm);
  line.rotation.x = -Math.PI / 2; line.position.y = 0.04; scene.add(line);
}

// helper: glowing wall box
function wallBlock(w, h, d, x, y, z, emissive) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
    new THREE.MeshStandardMaterial({ color: 0x151b2e, emissive: emissive || 0x16234a, emissiveIntensity: .5, roughness: .7 }));
  m.position.set(x, y, z); scene.add(m);
  return m;
}
// side walls
wallBlock(1.5, 4, ARENA * 2, -ARENA - 0.75, 2, 0);
wallBlock(1.5, 4, ARENA * 2, ARENA + 0.75, 2, 0);
// end walls with goal mouths (+z and -z)
for (const s of [1, -1]) {
  wallBlock(ARENA - GOAL_HALF, 4, 1.5, -(GOAL_HALF + (ARENA - GOAL_HALF) / 2), 2, s * ARENA);
  wallBlock(ARENA - GOAL_HALF, 4, 1.5, GOAL_HALF + (ARENA - GOAL_HALF) / 2, 2, s * ARENA);
  // tall wall above the mouth
  const top = new THREE.Mesh(new THREE.BoxGeometry(GOAL_HALF * 2, 26, 1.5),
    new THREE.MeshStandardMaterial({ color: 0x10141f, roughness: .8, transparent: true, opacity: .9 }));
  top.position.set(0, 2, s * ARENA); scene.add(top);
  // goal frame
  const fm = new THREE.MeshStandardMaterial({ color: 0xff8833, emissive: 0xff7722, emissiveIntensity: 1.6, roughness: .4 });
  for (const px of [-GOAL_HALF, GOAL_HALF]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.8, GOAL_H, 0.8), fm);
    post.position.set(px, GOAL_H / 2, s * ARENA); scene.add(post);
  }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(GOAL_HALF * 2 + 0.8, 0.8, 0.8), fm);
  bar.position.set(0, GOAL_H, s * ARENA); scene.add(bar);
  // net
  const net = new THREE.Mesh(new THREE.BoxGeometry(GOAL_HALF * 2 - 0.8, GOAL_H, 7),
    new THREE.MeshBasicMaterial({ color: 0xffaa66, wireframe: true, transparent: true, opacity: .35 }));
  net.position.set(0, GOAL_H / 2, s * (ARENA + 3.5)); scene.add(net);
  // goal mouth floor glow
  const gm = new THREE.Mesh(new THREE.PlaneGeometry(GOAL_HALF * 2, 8),
    new THREE.MeshBasicMaterial({ color: 0xff8833, transparent: true, opacity: .12 }));
  gm.rotation.x = -Math.PI / 2; gm.position.set(0, 0.05, s * (ARENA + 3)); scene.add(gm);
}

// boost pads
const pads = [];
const padGeom = new THREE.CylinderGeometry(2.2, 2.2, 0.15, 24);
function addPad(x, z) {
  const m = new THREE.Mesh(padGeom,
    new THREE.MeshStandardMaterial({ color: 0x0b2030, emissive: 0x22aaff, emissiveIntensity: 1.4, roughness: .4 }));
  m.position.set(x, 0.08, z); scene.add(m);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(2.2, 0.18, 8, 32),
    new THREE.MeshStandardMaterial({ color: 0x66ccff, emissive: 0x44aaff, emissiveIntensity: 2 }));
  ring.rotation.x = -Math.PI / 2; ring.position.copy(m.position); scene.add(ring);
  pads.push({ x, z, mesh: m, mat: m.material });
}
addPad(0, 0); addPad(0, 26); addPad(0, -26); addPad(-20, 13); addPad(20, -13);
addPad(20, 13); addPad(-20, -13);

// ---------- car factory ----------
function makeCar(color) {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.1, 4.4),
    new THREE.MeshStandardMaterial({ color, roughness: .35, metalness: .6 }));
  body.position.y = 0.75; g.add(body);
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(2, 0.9, 1.8),
    new THREE.MeshStandardMaterial({ color: 0x0c1220, roughness: .2, metalness: .8 }));
  cabin.position.set(0, 1.55, 0.3); g.add(cabin);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.25, 0.9),
    new THREE.MeshStandardMaterial({ color, roughness: .4, metalness: .5 }));
  spoiler.position.set(0, 1.7, -2.1); g.add(spoiler);
  const wheelGeom = new THREE.CylinderGeometry(0.55, 0.55, 0.4, 14);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x11141c, roughness: .8 });
  const wheels = [];
  for (const [wx, wz] of [[-1.35, 1.5], [1.35, 1.5], [-1.35, -1.5], [1.35, -1.5]]) {
    const w = new THREE.Mesh(wheelGeom, wheelMat);
    w.rotation.z = Math.PI / 2; w.position.set(wx, 0.55, wz);
    g.add(w); wheels.push(w);
  }
  // underglow
  const glow = new THREE.PointLight(color, 14, 8, 2);
  glow.position.set(0, 0.3, 0); g.add(glow);
  // boost flame
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.45, 1.6, 10),
    new THREE.MeshBasicMaterial({ color: 0x99ddff, transparent: true, opacity: .9 }));
  flame.rotation.x = -Math.PI / 2; flame.position.set(0, 0.9, -2.6); g.add(flame);
  scene.add(g);
  return {
    mesh: g, wheels, flame,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(),
    theta: 0, boost: 100,
    onGround: true,
  };
}

const player = makeCar(0x3f7fff);
const ai = makeCar(0xff4455);

// ball
const ballGroup = new THREE.Group();
const ball = new THREE.Mesh(new THREE.SphereGeometry(BALL_R, 24, 18),
  new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0x88bbff, emissiveIntensity: .35, roughness: .25 }));
ballGroup.add(ball);
const ballLight = new THREE.PointLight(0x88bbff, 30, 24, 2);
ballGroup.add(ballLight);
scene.add(ballGroup);
const ballState = { pos: new THREE.Vector3(0, 6, 0), vel: new THREE.Vector3(0, 0, 0) };

// trail
const trail = [];
for (let i = 0; i < 14; i++) {
  const t = new THREE.Mesh(new THREE.SphereGeometry(0.5, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0x88bbff, transparent: true, opacity: 0 }));
  scene.add(t); trail.push(t);
}
let trailTick = 0;

// ---------- input ----------
const keys = {};
let started = false, paused = false;
addEventListener('keydown', (e) => {
  if (e.code === 'Space') e.preventDefault();
  keys[e.code] = true;
  if (!started) { started = true; document.getElementById('start').style.display = 'none'; initAudio(); }
  if (e.code === 'KeyP') paused = !paused;
  if (e.code === 'KeyR') fullReset();
});
addEventListener('keyup', (e) => { keys[e.code] = false; });

// ---------- audio ----------
let actx = null;
function initAudio() { if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)(); }
function beep(freq, dur, type = 'sine', gain = 0.08, slideTo = null) {
  if (!actx) return;
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, actx.currentTime + dur);
  g.gain.setValueAtTime(gain, actx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.0001, actx.currentTime + dur);
  o.connect(g).connect(actx.destination);
  o.start(); o.stop(actx.currentTime + dur);
}
function goalSound() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => beep(f, .25, 'square', .1), i * 90)); }
function loseSound() { [392, 330, 262].forEach((f, i) => setTimeout(() => beep(f, .3, 'sawtooth', .07), i * 120)); }

// ---------- match state ----------
const UI = {
  sBlue: document.getElementById('scoreBlue'), sRed: document.getElementById('scoreRed'),
  timer: document.getElementById('timer'), stage: document.getElementById('stagelabel'),
  fill: document.getElementById('boostfill'), center: document.getElementById('centermsg'),
  end: document.getElementById('endmsg'),
};
let scoreBlue = 0, scoreRed = 0;
let matchT = MATCH_TIME;
let state = 'countdown', stateT = 0;          // countdown | play | goal | sudden | over
let suddenDeath = false;
let msgTimer = 0;

function fmt(t) {
  const m = Math.floor(t / 60), s = Math.floor(t % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}
function flash(msg, color) {
  UI.center.textContent = msg;
  UI.center.style.color = color || '#ffe36e';
  UI.center.style.opacity = 1;
  msgTimer = 2.2;
}
function resetPositions() {
  player.pos.set(0, 0, -16); player.vel.set(0, 0, 0); player.theta = 0;
  ai.pos.set(0, 0, 16); ai.vel.set(0, 0, 0); ai.theta = Math.PI;
  ballState.pos.set(0, 7, 0);
  ballState.vel.set((Math.random() - .5) * 6, 0, (Math.random() - .5) * 6);
}
function fullReset() {
  scoreBlue = 0; scoreRed = 0; matchT = MATCH_TIME; suddenDeath = false;
  player.boost = 100; ai.boost = 100;
  resetPositions();
  state = 'countdown'; stateT = 3.999;
  UI.end.style.display = 'none';
  flash('GET READY', '#9fb0d8');
}
fullReset();
UI.center.style.opacity = 0;

// ---------- physics helpers ----------
function steerToward(c, wantTheta, dt, rate) {
  let d = wantTheta - c.theta;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  c.theta += THREE.MathUtils.clamp(d, -rate * dt, rate * dt);
}

function driveCar(c, input, dt) {
  // input: {throttle -1..1, steer -1..1, jump, boost}
  const f = new THREE.Vector3(Math.sin(c.theta), 0, Math.cos(c.theta));
  const speed = c.vel.length();
  const steerScale = Math.min(1, speed / 8 + 0.15) * (input.throttle < -0.2 ? -1 : 1);
  c.theta += input.steer * 2.4 * steerScale * dt * (Math.abs(input.throttle) > 0.1 || speed > 1 ? 1 : 0);

  let accel = 0;
  if (input.throttle > 0) accel = 46 * input.throttle;
  else if (input.throttle < 0) accel = 26 * input.throttle;
  let boosting = false;
  if (input.boost && c.boost > 1 && input.throttle > 0.1) {
    accel += 55; c.boost = Math.max(0, c.boost - 38 * dt); boosting = true;
  }
  c.vel.addScaledVector(f, accel * dt);
  // drag
  const drag = c.onGround ? 1.35 : 0.25;
  c.vel.multiplyScalar(Math.exp(-drag * dt));
  // speed cap
  const maxS = (boosting ? 46 : 26);
  const hs = new THREE.Vector3(c.vel.x, 0, c.vel.z).length();
  if (hs > maxS) { c.vel.x *= maxS / hs; c.vel.z *= maxS / hs; }
  // jump / gravity
  if (input.jump && c.onGround) { c.vel.y = 15; c.onGround = false; beep(220, .12, 'sine', .05, 440); }
  c.vel.y -= GRAVITY_CAR * dt;
  c.pos.addScaledVector(c.vel, dt);
  if (c.pos.y <= 0) { c.pos.y = 0; c.vel.y = 0; c.onGround = true; }
  // walls
  if (Math.abs(c.pos.x) > CAR_LIMIT) { c.pos.x = Math.sign(c.pos.x) * CAR_LIMIT; c.vel.x *= -0.35; }
  const inMouth = Math.abs(c.pos.x) < GOAL_HALF - 1;
  for (const s of [1, -1]) {
    const limit = inMouth ? 47.5 : 37.5;
    if (s > 0 ? c.pos.z > limit : c.pos.z < -limit) {
      c.pos.z = Math.sign(c.pos.z) * limit;
      c.vel.z *= inMouth ? 0.3 : -0.35;
    }
  }
  c.flame.visible = boosting;
  c.flame.scale.setScalar(boosting ? 1 + Math.random() * 0.5 : 0.001);
  // wheels spin
  const spin = (c.vel.length() / 0.55) * dt;
  for (const w of c.wheels) w.rotation.x += spin;
  // sync mesh
  c.mesh.position.copy(c.pos);
  c.mesh.rotation.y = c.theta;
  return boosting;
}

function carBallCollide(c) {
  const d = new THREE.Vector3().subVectors(ballState.pos, c.pos);
  const minD = CAR_R + BALL_R;
  if (d.length() < minD) {
    const n = d.normalize();
    ballState.pos.copy(c.pos).addScaledVector(n, minD);
    const vRel = new THREE.Vector3().subVectors(ballState.vel, c.vel);
    const vn = vRel.dot(n);
    if (vn < 0) {
      ballState.vel.copy(c.vel).multiplyScalar(1.12).addScaledVector(n, -vn * 0.6 + 2.5);
      beep(140 + Math.min(500, -vn * 20), .1, 'triangle', .09);
    }
  }
}

function carCarCollide() {
  const d = new THREE.Vector3().subVectors(ai.pos, player.pos);
  const minD = CAR_R * 2;
  if (d.length() < minD) {
    const n = d.normalize();
    const push = (minD - d.length()) / 2;
    player.pos.addScaledVector(n, -push); ai.pos.addScaledVector(n, push);
    player.vel.x += -n.x * 4; player.vel.z += -n.z * 4;
    ai.vel.x += n.x * 4; ai.vel.z += n.z * 4;
  }
}

function ballPhysics(dt) {
  const b = ballState;
  b.vel.y -= GRAVITY_BALL * dt;
  b.vel.multiplyScalar(Math.exp(-0.18 * dt));
  b.pos.addScaledVector(b.vel, dt);
  // floor
  if (b.pos.y < BALL_R) {
    b.pos.y = BALL_R;
    if (b.vel.y < -2) beep(90, .08, 'sine', .05);
    b.vel.y *= -0.78; if (Math.abs(b.vel.y) < 1) b.vel.y = 0;
    b.vel.x *= 0.985; b.vel.z *= 0.985;
  }
  // side walls
  if (Math.abs(b.pos.x) > ARENA - 1.5 - BALL_R) {
    b.pos.x = Math.sign(b.pos.x) * (ARENA - 1.5 - BALL_R); b.vel.x *= -0.85;
    if (Math.abs(b.vel.x) > 3) beep(70, .07, 'sine', .05);
  }
  // end walls / goals
  for (const s of [1, -1]) {
    const zlim = s > 0 ? b.pos.z : -b.pos.z;
    const inMouth = Math.abs(b.pos.x) < GOAL_HALF - 0.4 && b.pos.y < GOAL_H - 0.4;
    if (zlim > ARENA - 1.5 - BALL_R && !inMouth) {
      b.pos.z = s * (ARENA - 1.5 - BALL_R); b.vel.z *= -0.85;
    } else if (inMouth) {
      // inside goal box: back of net
      if (zlim > ARENA + 5.5 - BALL_R) { b.pos.z = s * (ARENA + 5.5 - BALL_R); b.vel.z *= -0.4; }
      if (s > 0 ? b.pos.z > ARENA - 0.5 : b.pos.z < -(ARENA - 0.5)) {
        onGoal(s);
      }
      // top bar (crossbar) — bounce off wall above the mouth
      if (b.pos.y > GOAL_H + BALL_R * 0.5) { b.vel.y *= -0.5; b.pos.y = GOAL_H + BALL_R * 0.5; }
    }
  }
  carBallCollide(player); carBallCollide(ai);
  // sync
  ballGroup.position.copy(b.pos);
  ball.rotation.x += b.vel.z * dt * 0.4; ball.rotation.z -= b.vel.x * dt * 0.4;
  // trail
  trailTick++;
  if (trailTick % 2 === 0) {
    trail.shift(); trail.push(b.pos.clone());
    for (let i = 0; i < trail.length; i++) {
      trail[i].position.copy(trail[trail.length - 1 - i] || ballState.pos);
      trail[i].material.opacity = 0.28 * (1 - i / trail.length);
      trail[i].scale.setScalar(Math.max(0.01, 1 - i / 9));
    }
  }
}

// ---------- goals ----------
function onGoal(s) {
  if (state === 'over') return;
  // s=1 → ball entered z=+40 mouth → blue (player) scores
  if (s > 0) { scoreBlue++; flash('GOAL!', '#5ea0ff'); goalSound(); }
  else { scoreRed++; flash('RED SCORES', '#ff5566'); loseSound(); }
  UI.sBlue.textContent = scoreBlue; UI.sRed.textContent = scoreRed;
  if (!suddenDeath) { state = 'goal'; stateT = 2.4; }
  else { // sudden death ends the match
    state = 'over';
    const msg = scoreBlue > scoreRed ? 'YOU WIN! ' + scoreBlue + ' : ' + scoreRed
      : scoreRed > scoreBlue ? 'RED WINS ' + scoreRed + ' : ' + scoreBlue : 'DRAW ' + scoreBlue + ' : ' + scoreRed;
    UI.end.textContent = msg; UI.end.style.display = 'block';
    flash(msg, '#ffe36e');
  }
}

// ---------- AI ----------
let aiThinkT = 0;
let aiInput = { throttle: 1, steer: 0, jump: false, boost: false };
function aiBrain(dt) {
  aiThinkT -= dt;
  if (aiThinkT > 0) { aiInput.boost = false; return; }
  aiThinkT = 0.18;
  const b = ballState, a = ai;
  const goalTarget = new THREE.Vector3(0, 0, -ARENA + 4);       // player's goal
  const myGoal = new THREE.Vector3(0, 0, ARENA - 4);
  const distToBall = a.pos.distanceTo(b.pos);
  const ballInMyHalf = b.pos.z > 4;
  const ballComingToMe = b.pos.z > 0 && b.vel.z > 4;

  let tx, tz, useBoost = false, wantJump = false;
  if (ballInMyHalf && !ballComingToMe) {
    // defend: sit between ball and my goal
    tx = THREE.MathUtils.clamp(b.pos.x * 0.7, -16, 16);
    tz = Math.min(33, b.pos.z + 7);
  } else if (ballComingToMe) {
    // back out behind the ball, protect the goal
    tx = THREE.MathUtils.clamp(b.pos.x, -GOAL_HALF + 2, GOAL_HALF - 2);
    tz = Math.min(36, b.pos.z + 6);
    useBoost = true;
  } else {
    // attack: get behind the ball relative to player goal, then drive into it
    const dir = new THREE.Vector3().subVectors(b.pos, goalTarget).normalize();
    const behind = b.pos.clone().addScaledVector(dir, 4.5);
    tx = behind.x; tz = behind.z;
    const aligned = Math.abs(new THREE.Vector3().subVectors(b.pos, a.pos).normalize().angleTo(new THREE.Vector3().subVectors(goalTarget, b.pos).normalize())) < 0.35;
    useBoost = aligned && distToBall < 12;
    if (b.pos.y > 3 && a.onGround && distToBall < 6) wantJump = true;
  }
  const want = Math.atan2(tx - a.pos.x, tz - a.pos.z);
  steerToward(a, want, 0.18, 2.2);
  aiInput.steer = 0; // handled via steerToward already
  aiInput.throttle = 1;
  aiInput.boost = useBoost && a.boost > 20;
  aiInput.jump = wantJump;
  if (ballInMyHalf && b.pos.y < 1 && distToBall < 20) aiInput.throttle = 0.7;
}

// ---------- main loop ----------
const camPos = new THREE.Vector3(0, 30, -60);
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  let dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!paused) update(dt);
  // camera follows player
  const f = new THREE.Vector3(Math.sin(player.theta), 0, Math.cos(player.theta));
  const desired = new THREE.Vector3().copy(player.pos).addScaledVector(f, -13.5);
  desired.y = player.pos.y + 8;
  camPos.lerp(desired, 1 - Math.exp(-7 * dt));
  camera.position.copy(camPos);
  const look = new THREE.Vector3().copy(player.pos).addScaledVector(f, 8).add(ballState.pos.clone().multiplyScalar(0.12)).add(new THREE.Vector3(0, 1, 0));
  camera.lookAt(look);
  // boost bar
  UI.fill.style.width = player.boost + '%';
  renderer.render(scene, camera);
}

function update(dt) {
  stateT -= dt;
  if (msgTimer > 0) { msgTimer -= dt; if (msgTimer <= 0) UI.center.style.opacity = 0; }

  if (state === 'countdown') {
    const n = Math.ceil(stateT);
    const label = stateT > 3 ? '' : stateT > 2 ? '3' : stateT > 1 ? '2' : stateT > 0 ? '1' : 'GO!';
    if (label && label !== UI.center.textContent) { UI.center.textContent = label; UI.center.style.opacity = 1; if (label !== 'GO!') beep(330, .15, 'square', .06); }
    if (stateT <= -0.8) { state = 'play'; UI.center.textContent = 'GO!'; UI.center.style.opacity = 1; msgTimer = 1; beep(660, .3, 'square', .08); }
    // freeze everything but let the scene settle
    renderer.render(scene, camera);
    return;
  }

  if (state === 'goal' && stateT <= 0) {
    resetPositions();
    state = 'play';
  }

  if (state === 'play') {
    matchT -= dt;
    if (matchT <= 0 && !suddenDeath) {
      matchT = 0; suddenDeath = true;
      UI.stage.textContent = 'SUDDEN DEATH';
      flash('SUDDEN DEATH', '#ff8833'); beep(880, .4, 'sawtooth', .08);
    }
  }

  if (state === 'play' || state === 'sudden') {
    const pInput = {
      throttle: (keys['KeyW'] ? 1 : 0) + (keys['KeyS'] ? -1 : 0),
      steer: (keys['KeyA'] ? -1 : 0) + (keys['KeyD'] ? 1 : 0),
      jump: keys['Space'], boost: keys['ShiftLeft'] || keys['ShiftRight'],
    };
    driveCar(player, pInput, dt);
    aiBrain(dt);
    driveCar(ai, aiInput, dt);
    carCarCollide();
    ballPhysics(dt);
    // boost pads
    for (const p of pads) {
      for (const c of [player, ai]) {
        if (Math.hypot(c.pos.x - p.x, c.pos.z - p.z) < 2.6 && c.boost < 100) {
          c.boost = Math.min(100, c.boost + 55 * dt * 4);
          p.mat.emissiveIntensity = 2.6;
        }
      }
      p.mat.emissiveIntensity = THREE.MathUtils.lerp(p.mat.emissiveIntensity, 1.4, dt * 3);
    }
  }

  if (state === 'over') {
    // idle spin so the scene keeps moving behind the message
    driveCar(player, { throttle: 0, steer: 0, jump: false, boost: false }, dt);
    driveCar(ai, { throttle: 0, steer: 0, jump: false, boost: false }, dt);
    ballPhysics(dt);
  }

  // timer HUD
  UI.timer.textContent = suddenDeath ? 'SD' : fmt(Math.max(0, matchT));
}
requestAnimationFrame(loop);
