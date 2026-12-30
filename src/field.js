// 5184 çiçek tek bir BatchedMesh içinde: her türün 2 açılma hâli ve 3 ayrıntı düzeyi vardır; görünmeyenler çizilmez.
import * as THREE from 'three';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import { speciesGeometry, flowerMaterial, speciesOf, SPECIES_N, TOTAL } from './flowers.js';

function simplify(g, target) { // uzaktan görünüş: aynı çiçeğin çok az üçgenli hâli
  const idx = new Uint32Array(g.index.array); if (idx.length <= target * 3) return g;
  const [out] = MeshoptSimplifier.simplifySloppy(idx, g.attributes.position.array, 3, null, target * 3, .08), map = new Map(), n = new THREE.BufferGeometry(), src = [];
  const ni = Array.from(out, (i) => { if (!map.has(i)) { map.set(i, src.length); src.push(i); } return map.get(i); });
  for (const k of ['position', 'color', 'aQ', 'normal']) { const a = g.attributes[k].array, b = new Float32Array(src.length * 3); src.forEach((i, j) => b.set(a.subarray(i * 3, i * 3 + 3), j * 3)); n.setAttribute(k, new THREE.BufferAttribute(b, 3)); }
  n.setIndex(ni); return n;
}
const vary = (i, k) => { const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return x - Math.floor(x); };
export const sizeOf = (i) => .84 + vary(i, 1) * .32; // aynı türün bireyleri boyca ayrılır
export async function buildField(scene, step) {
  await MeshoptSimplifier.ready; const geo = []; let V = 0, I = 0;
  for (let s = 0; s < SPECIES_N; s++) { const lo = [0, 1].map((v) => speciesGeometry(s, v, true)), hi = [0, 1].map((v) => { const g = speciesGeometry(s, v); return g.index.count > 15e3 ? lo[v] : g; }), l = [...hi, ...lo.map((g) => simplify(g, 1300)), simplify(lo[0], 300)]; geo.push(l); for (const g of l) { V += g.attributes.position.count; I += g.index.count; } await step(s / SPECIES_N); }
  const m = new THREE.BatchedMesh(TOTAL, V, I, flowerMaterial()), ids = geo.map((l) => l.map((g) => m.addGeometry(g))), X = new Float32Array(TOTAL), Z = new Float32Array(TOTAL), hid = new Uint8Array(TOTAL).fill(1), lod = new Uint8Array(TOTAL).fill(9), c = new THREE.Color();
  m.sortObjects = false; m.castShadow = m.receiveShadow = true; m.frustumCulled = false;
  for (let i = 0; i < TOTAL; i++) { m.addInstance(ids[speciesOf(i)][4]); m.setVisibleAt(i, false); const b = .9 + vary(i, 2) * .16, w = (vary(i, 3) - .5) * .07; m.setColorAt(i, c.setRGB(b * (1 + w), b, b * (1 - w))); }
  scene.add(m);
  return {
    mesh: m, geo: (i) => geo[speciesOf(i)][i & 1], matrix: (i, o) => m.getMatrixAt(i, o), near: 3.4, far: 7.5,
    set(i, mx) { if (!mx) { if (!hid[i]) { hid[i] = 1; m.setVisibleAt(i, false); } return; } X[i] = mx.elements[12]; Z[i] = mx.elements[14]; m.setMatrixAt(i, mx); if (hid[i]) { hid[i] = 0; m.setVisibleAt(i, true); } },
    update(p) { for (let i = 0; i < TOTAL; i++) { if (hid[i]) continue; const d = Math.hypot(X[i] - p.x, Z[i] - p.z), l = d < this.near ? 0 : d < this.far ? 1 : 2; if (l !== lod[i]) { lod[i] = l; m.setGeometryIdAt(i, ids[speciesOf(i)][l === 2 ? 4 : l * 2 + (i & 1)]); } } },
  };
}
