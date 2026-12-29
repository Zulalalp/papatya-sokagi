// Gömülü varlıklar: Poly Haven / ambientCG (CC0). Hepsi derlemede index.html içine girer, oyun internetsiz çalışır.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { MeshoptSimplifier } from 'three/addons/libs/meshopt_simplifier.module.js';
import glbUrl from '../assets/props.glb?inline'; import envUrl from '../assets/env.hdr?inline'; import skyUrl from '../assets/sky.webp?inline';
const texUrls = import.meta.glob('../assets/tex/*.webp', { eager: true, query: '?inline', import: 'default' });
const bytes = (u) => { const s = atob(u.slice(u.indexOf(',') + 1)), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; };

export async function loadAssets(renderer) {
  const tl = new THREE.TextureLoader(), an = Math.min(8, renderer.capabilities.getMaxAnisotropy()), tex = {};
  const load = async (u, srgb) => { const t = await tl.loadAsync(u); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = an; if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t; };
  const jobs = Object.entries(texUrls).map(async ([p, u]) => { const [, n, k] = p.match(/(\w+)_(\w)\.webp$/); (tex[n] ||= {})[{ d: 'map', n: 'normalMap', r: 'roughnessMap' }[k]] = await load(u, k === 'd'); });
  const gl = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder), [gltf, sky] = await Promise.all([gl.parseAsync(bytes(glbUrl), ''), load(skyUrl, true), ...jobs]);
  sky.mapping = THREE.EquirectangularReflectionMapping;
  const h = new HDRLoader().setDataType(THREE.FloatType).parse(bytes(envUrl)); for (let i = 0; i < h.data.length; i += 4) { const d = h.data, g = (d[i] + d[i + 1] + d[i + 2]) / 3; d[i] = (g + (d[i] - g) * .3) * 1.05; d[i + 1] = g + (d[i + 1] - g) * .3; d[i + 2] = (g + (d[i + 2] - g) * .3) * .95; } const eq = new THREE.DataTexture(h.data, h.width, h.height, THREE.RGBAFormat, h.type); eq.mapping = THREE.EquirectangularReflectionMapping; eq.minFilter = eq.magFilter = THREE.LinearFilter; eq.flipY = true; eq.needsUpdate = true;
  const pm = new THREE.PMREMGenerator(renderer), env = pm.fromEquirectangular(eq).texture; pm.dispose(); eq.dispose();
  // ağır modeller hafifletilir (köşeler aynı kalır, yalnızca üçgen sayısı düşer)
  await MeshoptSimplifier.ready; const lighten = (g) => { const n = g.index?.count / 3; if (!(n > 2500)) return; const a = g.attributes.position, p = new Float32Array(a.count * 3); for (let i = 0; i < a.count; i++) { p[i * 3] = a.getX(i); p[i * 3 + 1] = a.getY(i); p[i * 3 + 2] = a.getZ(i); } const [ix] = MeshoptSimplifier.simplify(new Uint32Array(g.index.array), p, 3, Math.floor(Math.max(2000, n * .35)) * 3, .012, ['Prune']); g.setIndex(new THREE.BufferAttribute(ix, 1)); };
  const props = {}; gltf.scene.updateMatrixWorld(true);
  for (const g of gltf.scene.children) { const list = []; g.traverse((o) => { if (o.isMesh) { const m = o.material; for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]) m[k].anisotropy = 4; if (m.alphaMode === 'BLEND' || m.transparent) { m.transparent = !/leaves|leaf|plant|fern|shrub|cala/i.test(m.name); if (!m.transparent) { m.alphaTest = .4; m.depthWrite = true; } } lighten(o.geometry); list.push({ geo: o.geometry, mat: m, mx: o.matrixWorld.clone() }); } }); props[g.name] = list; }
  return { tex, props, env, sky };
}
