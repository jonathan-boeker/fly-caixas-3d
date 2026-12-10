import * as THREE from '../vendor/three.module.js';
import { OrbitControls } from '../vendor/OrbitControls.js';
import { packBoxes } from './packer.js';

// ===== Estado =====
const state = {
  main: { w: 10, h: 6, d: 8 },
  boxes: [], // { id, letter, color, w,h,d, visible }
  nextId: 1,
};

// Paleta com cores vivas
const PALETTE = ['#ff5c6c', '#ffb454', '#4ade80', '#38bdf8', '#c084fc', '#f472b6', '#facc15', '#2dd4bf', '#fb923c', '#a3e635'];

// ===== Cena =====
const canvas = document.getElementById('scene');
const stage = document.getElementById('stage');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
const scene = new THREE.Scene();
scene.background = new THREE.Color('#0d0f12');
scene.fog = new THREE.Fog('#0d0f12', 60, 140);

const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 500);
camera.position.set(14, 10, 16);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 4;
controls.maxDistance = 100;

// Luzes
scene.add(new THREE.AmbientLight(0xffffff, 0.55));
const sun = new THREE.DirectionalLight(0xffffff, 1.4);
sun.position.set(12, 20, 10);
scene.add(sun);
const fill = new THREE.DirectionalLight(0x8fb8ff, 0.4);
fill.position.set(-10, -6, -8);
scene.add(fill);

// Chão em grade sutil
const grid = new THREE.GridHelper(80, 40, 0x2a3138, 0x1a1f24);
grid.position.y = -0.01;
scene.add(grid);

// Grupos
const mainGroup = new THREE.Group();
const boxesGroup = new THREE.Group();
scene.add(mainGroup, boxesGroup);

// ===== Caixa principal =====
function rebuildMain() {
  mainGroup.clear();
  const { w, h, d } = state.main;

  // Faces transparentes
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#9db4d0',
    transparent: true,
    opacity: 0.07,
    roughness: 0.15,
    metalness: 0,
    transmission: 0.6,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mainBox = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), glassMat);
  mainBox.position.y = h / 2;
  mainGroup.add(mainBox);

  // Arestas em destaque
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(w, h, d)),
    new THREE.LineBasicMaterial({ color: '#ffb454', transparent: true, opacity: 0.9 })
  );
  edges.position.y = h / 2;
  mainGroup.add(edges);

  // Ajusta a câmera/grade ao tamanho
  controls.target.set(0, h / 2, 0);
}

// ===== Texto (letra) em cada caixa =====
function makeLetterSprite(letter, color) {
  const size = 128;
  const cv = document.createElement('canvas');
  cv.width = cv.height = size;
  const ctx = cv.getContext('2d');
  ctx.font = `700 ${size * 0.62}px monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = size * 0.06;
  ctx.strokeStyle = 'rgba(0,0,0,0.75)';
  ctx.fillStyle = color;
  ctx.strokeText(letter, size / 2, size / 2 + 6);
  ctx.fillText(letter, size / 2, size / 2 + 6);

  const tex = new THREE.CanvasTexture(cv);
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.setScalar(0.9);
  return sprite;
}

// ===== Caixas menores =====
function addBox() {
  const w = clampNum('sub-w', 0.5, 40);
  const h = clampNum('sub-h', 0.5, 40);
  const d = clampNum('sub-d', 0.5, 40);

  if (!fitsInside(w, h, d)) {
    toast(`A caixa não cabe: maior que a principal (${state.main.w}×${state.main.h}×${state.main.d})`);
    return;
  }

  const letter = String.fromCharCode(65 + ((state.nextId - 1) % 26));
  const color = PALETTE[(state.nextId - 1) % PALETTE.length];

  state.boxes.push({
    id: state.nextId++,
    letter, color, w, h, d,
    visible: true,
    mesh: null, sprite: null,
  });
  repack();
  renderList();
}

function fitsInside(w, h, d) {
  return w <= state.main.w && h <= state.main.h && d <= state.main.d;
}

function repack() {
  boxesGroup.clear();

  const placed = packBoxes(state.main, state.boxes);

  if (!placed) {
    // Devolve as caixas sem posição (ficam ocultas até caber de novo)
    for (const b of state.boxes) { b.mesh = null; b.sprite = null; b.unplaced = true; }
    toast('Não deu para encaixar — aumente a caixa principal ou reduza as caixas menores');
    renderList();
    return;
  }

  for (const b of state.boxes) b.unplaced = false;

  for (const p of placed) {
    const b = p.box;
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(b.w, b.h, b.d),
      new THREE.MeshPhysicalMaterial({
        color: b.color,
        transparent: true,
        opacity: 0.45,
        roughness: 0.3,
        metalness: 0.05,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    mesh.position.set(p.x, p.y, p.z);
    mesh.visible = b.visible;

    // Arestas coloridas
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(mesh.geometry),
      new THREE.LineBasicMaterial({ color: b.color, transparent: true, opacity: 0.95 })
    );
    edges.position.copy(mesh.position);
    edges.visible = b.visible;

    const sprite = makeLetterSprite(b.letter, b.color);
    sprite.position.copy(mesh.position);
    sprite.scale.setScalar(Math.min(b.w, b.h, b.d) * 0.7);
    sprite.visible = b.visible;

    boxesGroup.add(mesh, edges, sprite);
    b.mesh = mesh;
    b.sprite = sprite;
    b.edges = edges;
  }
}

function toggleBox(id) {
  const b = state.boxes.find(x => x.id === id);
  if (!b) return;
  b.visible = !b.visible;
  repack();
  renderList();
}

function deleteBox(id) {
  const i = state.boxes.findIndex(x => x.id === id);
  if (i < 0) return;
  state.boxes.splice(i, 1);
  repack();
  renderList();
}

function resetAll() {
  state.boxes = [];
  state.nextId = 1;
  repack();
  renderList();
}

// ===== UI =====
const $ = id => document.getElementById(id);

function clampNum(id, min, max) {
  const el = $(id);
  let v = parseFloat(el.value);
  if (isNaN(v)) v = min;
  v = Math.min(max, Math.max(min, v));
  el.value = v;
  return v;
}

function renderList() {
  const ul = $('box-list');
  ul.innerHTML = '';
  $('box-count').textContent = state.boxes.length;

  for (const b of state.boxes) {
    const li = document.createElement('li');
    li.className = 'box-item' + (b.visible ? '' : ' hidden-box');
    li.innerHTML = `
      <span class="box-swatch" style="background:${b.color}"></span>
      <span class="box-letter" style="color:${b.color}">${b.letter}</span>
      <span class="box-size">${b.w}×${b.h}×${b.d}</span>
      <button title="${b.visible ? 'Ocultar' : 'Mostrar'}" data-act="toggle" data-id="${b.id}">${b.visible ? '👁' : '🚫'}</button>
      <button title="Excluir" data-act="del" data-id="${b.id}" style="color:var(--danger)">✕</button>
    `;
    ul.appendChild(li);
  }
}

$('box-list').addEventListener('click', e => {
  const btn = e.target.closest('button');
  if (!btn) return;
  const id = Number(btn.dataset.id);
  btn.dataset.act === 'toggle' ? toggleBox(id) : deleteBox(id);
});

$('btn-add').addEventListener('click', addBox);
$('btn-reset').addEventListener('click', resetAll);

// Entrada da caixa principal — reconstrói em tempo real
for (const [id, key] of [['main-w', 'w'], ['main-h', 'h'], ['main-d', 'd']]) {
  $(id).addEventListener('input', () => {
    const v = clampNum(id, 1, 40);
    state.main[key] = v;
    rebuildMain();
    repack(); // tenta reencaixar com o novo tamanho
  });
}

// Toast
let toastTimer;
function toast(msg, ok = false) {
  const el = $('toast');
  el.textContent = msg;
  el.className = ok ? 'show ok' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.className = '', 2600);
}

// ===== Loop e resize =====
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight;
  renderer.setSize(w, h, false);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(stage);

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

rebuildMain();
renderList();
resize();
animate();