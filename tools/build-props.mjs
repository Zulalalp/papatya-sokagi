// Poly Haven (CC0) modellerini küçültüp tek bir assets/props.glb dosyasında birleştirir.
// Kullanım: node build-props.mjs <loc.json> <önbellek> <çıktı.glb>   (loc.json: model adı -> github.com/zuujis-cc0 deposu)
import fs from 'fs'; import path from 'path';
import { NodeIO, Document } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { weld, simplify, flatten, join, dedup, prune, meshopt, textureCompress, mergeDocuments, unpartition, transformMesh } from '@gltf-transform/functions';
import { MeshoptSimplifier, MeshoptEncoder } from 'meshoptimizer'; import sharp from 'sharp';
const [, , locF, cache, out] = process.argv, loc = JSON.parse(fs.readFileSync(locF));
// ad: [hedef üçgen, doku boyutu]
const M = { painted_wooden_cabinet: [2300, 512], painted_wooden_cabinet_02: [1000, 512], painted_wooden_chair_01: [724, 256], painted_wooden_nightstand: [470, 256], painted_wooden_stool: [676, 256], painted_wooden_bench: [630, 256], painted_wooden_sofa: [3000, 512], vintage_cabinet_01: [9000, 512], wooden_bookshelf_worn: [2500, 512], Sofa_01: [4100, 512], ArmChair_01: [4500, 512], Rockingchair_01: [4500, 512], CoffeeTable_01: [4500, 512], round_wooden_table_01: [2500, 512], WoodenTable_01: [952, 512], wine_barrel_01: [1800, 512], wooden_bucket_01: [1500, 256], wooden_bucket_02: [1800, 256], wooden_crate_01: [1500, 512], wicker_basket_01: [4500, 256], planter_box_01: [1500, 512], treasure_chest: [9000, 512], watering_can_metal_01: [2500, 256], wooden_ladder: [1600, 256], spinning_wheel_01: [9000, 256], tea_set_01: [6000, 256], jug_01: [1500, 256], metal_jug: [1500, 256], book_encyclopedia_set_01: [4000, 256], standing_chalkboard_01: [1200, 256], CashRegister_01: [7000, 512], vintage_grandfather_clock_01: [6000, 512], mantel_clock_01: [4000, 256], vintage_telephone_wall_clock: [5000, 512], Chandelier_02: [9000, 256], street_lamp_01: [5000, 256], fancy_picture_frame_01: [938, 512], fancy_picture_frame_02: [6000, 512], hanging_picture_frame_03: [3500, 256], ornate_mirror_01: [4000, 256], antique_ceramic_vase_01: [1800, 512], ceramic_vase_02: [1300, 512], planter_pot_clay: [1300, 512], brass_vase_03: [1400, 256], potted_plant_01: [22000, 512], potted_plant_02: [16000, 512], potted_plant_04: [6000, 512], fern_02: [6232, 512], calathea_orbifolia_01: [9000, 512], shrub_04: [14000, 512], periwinkle_plant: [12000, 512], concrete_cat_statue: [3000, 256] };
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await MeshoptSimplifier.ready; await MeshoptEncoder.ready; sharp.concurrency(2);
async function fetchTo(url, f) { if (fs.existsSync(f)) return; const r = await fetch(url); if (!r.ok) throw new Error(url + ' ' + r.status); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, Buffer.from(await r.arrayBuffer())); }
async function one([n, [tri, px]]) {
  const base = `https://raw.githubusercontent.com/zuujis-cc0/${loc[n]}/HEAD/${n}/1k/`, dir = `${cache}/${n}/`, g = `${dir}${n}_1k.gltf`;
  await fetchTo(`${base}${n}_1k.gltf`, g); const j = JSON.parse(fs.readFileSync(g));
  await Promise.all([...j.buffers, ...(j.images || [])].map((x) => fetchTo(base + x.uri, dir + x.uri)));
  const d = await io.read(g), root = d.getRoot(); let count = 0; const cnt = () => root.listMeshes().flatMap((m) => m.listPrimitives()).reduce((a, p) => a + p.getIndices().getCount() / 3, 0);
  await d.transform(weld(), flatten(), join({ keepNamed: false })); count = cnt();
  if (count > tri * 1.05) await d.transform(simplify({ simplifier: MeshoptSimplifier, ratio: tri / count, error: .02 }));
  await d.transform(prune(), textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [px, px], quality: 72 }));
  const sc = root.listScenes()[0], h = d.createNode(n); for (const c of sc.listChildren()) { sc.removeChild(c); h.addChild(c); } sc.addChild(h);
  console.log(n, count, '->', Math.round(cnt())); return d;
}
const list = Object.entries(M), docs = []; for (let i = 0; i < list.length; i += 6) docs.push(...await Promise.all(list.slice(i, i + 6).map(one)));
const T = new Document(); for (const d of docs) mergeDocuments(T, d);
const all = T.createScene('props'); for (const s of T.getRoot().listScenes()) if (s !== all) { for (const c of s.listChildren()) all.addChild(c); s.dispose(); }
await T.transform(dedup(), prune(), unpartition(), meshopt({ encoder: MeshoptEncoder, level: 'medium' }));
await io.write(out, T); console.log('toplam', (fs.statSync(out).size / 1e6).toFixed(1), 'MB');
