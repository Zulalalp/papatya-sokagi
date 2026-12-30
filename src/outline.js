// Seçim ışığı: üzerinde durulan çiçeğin/saksının içi hafifçe aydınlanır, kenarı net bir çizgiyle belirginleşir.
import * as THREE from 'three';
const N = 16, cache = new WeakMap();
const ringed = (g) => { if (!cache.has(g)) { const o = new THREE.InstancedBufferGeometry(); o.setAttribute('position', g.attributes.position); o.setIndex(g.index); const f = new Float32Array(N * 2); for (let i = 0; i < N; i++) { const r = i % 2 ? 1 : .55, a = i / N * Math.PI * 2; f[i * 2] = Math.cos(a) * r; f[i * 2 + 1] = Math.sin(a) * r; } o.setAttribute('off', new THREE.InstancedBufferAttribute(f, 2)); o.instanceCount = N; cache.set(g, o); } return cache.get(g); };
export class Outline {
  constructor(scene, ref, color, glow) {
    const base = { transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, stencilWrite: true, stencilRef: ref, stencilFunc: THREE.NotEqualStencilFunc, stencilZPass: THREE.ReplaceStencilOp };
    this.fill = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ ...base, color, opacity: glow, toneMapped: false }));
    this.u = { px: { value: new THREE.Vector2() }, col: { value: new THREE.Color(color) } };
    this.line = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ ...base, uniforms: this.u, vertexShader: 'attribute vec2 off; uniform vec2 px; void main(){ vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.); p.xy += off * px * p.w; gl_Position = p; }', fragmentShader: 'uniform vec3 col; void main(){ gl_FragColor = vec4(col, 1.); \n#include <colorspace_fragment>\n }' }));
    this.fill.renderOrder = 20 + ref; this.line.renderOrder = 20.5 + ref; for (const m of [this.fill, this.line]) { m.frustumCulled = false; m.matrixAutoUpdate = false; m.visible = false; scene.add(m); }
  }
  show(geo, matrix, width = 3) {
    this.fill.visible = this.line.visible = true; this.fill.geometry = geo; this.line.geometry = ringed(geo);
    for (const m of [this.fill, this.line]) { m.matrix.copy(matrix); m.matrixWorldNeedsUpdate = true; } this.u.px.value.set(width * 2 / innerWidth, width * 2 / innerHeight);
  }
  hide() { this.fill.visible = this.line.visible = false; }
}
