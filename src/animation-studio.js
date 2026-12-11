import '@animatorkit/editor';
import { animate, stagger, createTimeline } from 'animejs';
import * as THREE from 'three';

const $ = selector => document.querySelector(selector);
const active = new Map();
const duration = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : Number($('#duration').value);
$('#duration').addEventListener('input', () => $('#value').textContent = $('#duration').value);

// The SVG path length determines the starting dash offset.
const logo = $('#logo');
const length = logo.getTotalLength();
logo.style.strokeDasharray = String(length);

// Three.js renders the cube whenever Anime.js updates its rotation.
let cube, render = () => {};
try {
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setSize(300, 180);
  $('#threeStage').append(renderer.domElement);
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 300 / 180, 0.1, 100);
  camera.position.z = 4;
  cube = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshNormalMaterial());
  scene.add(cube);
  render = () => renderer.render(scene, camera);
  render();
} catch {
  $('#threeStage').textContent = 'WebGL is unavailable on this device.';
  $('[data-play="three"]').disabled = true;
}

const labs = {
  type: () => animate('.word', {
    x: { from: -80, to: 0 }, opacity: { from: 0, to: 1 },
    duration: duration(), ease: 'outExpo'
  }),
  buttons: () => animate('#demoButton', {
    scale: [1, 0.85, 1], duration: duration()
  }),
  cards: () => animate('.product', {
    y: { from: 40, to: 0 }, opacity: { from: 0, to: 1 },
    delay: stagger(duration() / 5), duration: duration()
  }),
  svg: () => animate(logo, {
    strokeDashoffset: { from: length, to: 0 }, duration: duration()
  }),
  three: () => animate(cube.rotation, {
    x: { from: 0, to: Math.PI * 2 }, y: { from: 0, to: Math.PI * 2 },
    duration: duration(), onUpdate: render, onComplete: render
  }),
  timeline: () => createTimeline({ defaults: { duration: duration() / 3 } })
    .add('#first', { y: [0, -35, 0] })
    .add('#second', { y: [0, -35, 0] })
    .add('#third', { y: [0, -35, 0] })
};

// Show the actual function used by each lab, rather than a disconnected example.
for (const [id, play] of Object.entries(labs)) {
  $(`#${id} pre`).textContent = play.toString();
}
document.querySelectorAll('[data-play]').forEach(button => {
  button.addEventListener('click', () => {
    const id = button.dataset.play;
    active.get(id)?.revert();
    active.set(id, labs[id]());
    $('#status').textContent = 'Playing ' + id;
  });
});
$('#stop').addEventListener('click', () => {
  for (const animation of active.values()) animation.revert();
  active.clear();
  render();
  $('#status').textContent = 'Animations reset.';
});
