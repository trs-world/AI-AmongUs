import {
    Scene, HemisphericLight, DirectionalLight, ArcRotateCamera,
    MeshBuilder, StandardMaterial, Color3, Color4, Vector3, Mesh, TransformNode,
} from "@babylonjs/core";

/* ── Types ── */
export interface CollisionBox { min: Vector3; max: Vector3; }
export interface WorldItem { mesh: Mesh; kind: "shell" | "nut" | "rare"; collected: boolean; }
export interface House { collision: CollisionBox; label: string; doorPos: Vector3; }
export interface InteriorRoom {
    label: string; center: Vector3; width: number; depth: number;
    walls: CollisionBox[]; enterPos: Vector3; exitPos: Vector3; returnPos: Vector3;
    interiorMin: Vector3; interiorMax: Vector3; cameraRadius: number;
    doorSide: 'n' | 's' | 'e' | 'w';
}
export interface World {
    groundTiles: Mesh[]; groundMin: Vector3; groundMax: Vector3;
    houses: House[]; shop: House;
    allWalls: CollisionBox[]; interiors: InteriorRoom[];
    items: WorldItem[]; camera: ArcRotateCamera; sea: Mesh;
    state: { currentRoom: string | null; cooldown: number; loanLevel: number };
}

/* ── Palette ── */
const C = {
    ground: new Color3(.55, .82, .52), groundAlt: new Color3(.48, .78, .46),
    sea: new Color3(.4, .7, .9), sky: new Color4(.7, .88, .98, 1),
    // Houses
    h1: new Color3(.76, .52, .38), h2: new Color3(.85, .45, .42), h3: new Color3(.72, .62, .48),
    h4: new Color3(.82, .6, .45), h5: new Color3(.65, .55, .75), h6: new Color3(.55, .72, .65),
    h7: new Color3(.58, .68, .8), h8: new Color3(.78, .65, .55), h9: new Color3(.88, .72, .52),
    // Facilities
    shopW: new Color3(.95, .88, .65), police: new Color3(.45, .55, .78),
    post: new Color3(.85, .55, .45), hall: new Color3(.7, .65, .55),
    roof: new Color3(.6, .35, .25), roofShop: new Color3(.45, .7, .45),
    roofPolice: new Color3(.35, .45, .65), roofPost: new Color3(.7, .4, .35), roofHall: new Color3(.55, .5, .42),
    // Interior
    iWall: new Color3(.85, .78, .68), iFloor: new Color3(.92, .85, .72),
    // Nature
    shell: new Color3(.95, .78, .82), nut: new Color3(.72, .55, .35),
    treeTrunk: new Color3(.55, .38, .25), treeLeaf: new Color3(.35, .7, .35),
    fl1: new Color3(.95, .6, .7), fl2: new Color3(.85, .75, .95), fl3: new Color3(1, .92, .55),
};
function mat(s: Scene, c: Color3, n: string) { const m = new StandardMaterial(n, s); m.diffuseColor = c; m.specularColor = new Color3(.1, .1, .1); return m; }

/* ── Island (9×6 grid = 54 tiles) ── */
const TILE = 10;
const TILES: [number, number][] = [];
for (let gx = 0; gx < 9; gx++)for (let gz = 0; gz < 6; gz++)TILES.push([gx, gz]);

export function isOnIsland(x: number, z: number): boolean {
    for (const [gx, gz] of TILES) {
        const cx = gx * TILE, cz = -gz * TILE, h = TILE / 2;
        if (x >= cx - h && x <= cx + h && z >= cz - h && z <= cz + h) return true;
    } return false;
}
function createGround(scene: Scene) {
    const tiles: Mesh[] = []; let mnX = 1e9, mnZ = 1e9, mxX = -1e9, mxZ = -1e9;
    TILES.forEach(([gx, gz], i) => {
        const x = gx * TILE, z = -gz * TILE;
        const t = MeshBuilder.CreateGround(`t${i}`, { width: TILE, height: TILE }, scene); t.position.set(x, 0, z);
        t.material = mat(scene, (gx + gz) % 2 === 0 ? C.ground : C.groundAlt, `gm${i}`); tiles.push(t);
        const h = TILE / 2; mnX = Math.min(mnX, x - h); mnZ = Math.min(mnZ, z - h); mxX = Math.max(mxX, x + h); mxZ = Math.max(mxZ, z + h);
    }); return { tiles, min: new Vector3(mnX, 0, mnZ), max: new Vector3(mxX, 0, mxZ) };
}

/* ── Exterior house (solid box) ── */
function buildExt(scene: Scene, px: number, pz: number, w: number, d: number, h: number, wc: Color3, rc: Color3, label: string, dd: 'n' | 's' | 'e' | 'w'): House {
    const wm = MeshBuilder.CreateBox(`hw_${label}`, { width: w, height: h, depth: d }, scene);
    wm.position = new Vector3(px, h / 2, pz); wm.material = mat(scene, wc, `hwm_${label}`);
    const rf = MeshBuilder.CreateBox(`hr_${label}`, { width: w + .6, height: .5, depth: d + .6 }, scene);
    rf.position = new Vector3(px, h + .25, pz); rf.material = mat(scene, rc, `hrm_${label}`);
    const rt = MeshBuilder.CreateBox(`hrt_${label}`, { width: w * .4, height: .4, depth: d * .4 }, scene);
    rt.position = new Vector3(px, h + .7, pz); rt.material = mat(scene, rc, `hrtm_${label}`);
    // door deco
    const dw = dd === 'e' || dd === 'w' ? .1 : .8, dh_ = dd === 'e' || dd === 'w' ? .8 : .1;
    const dr = MeshBuilder.CreateBox(`hd_${label}`, { width: dw, height: 1.4, depth: dh_ }, scene);
    const dox = dd === 'w' ? -w / 2 - .05 : dd === 'e' ? w / 2 + .05 : 0;
    const doz = dd === 's' ? -d / 2 - .05 : dd === 'n' ? d / 2 + .05 : 0;
    dr.position = new Vector3(px + dox, .7, pz + doz); dr.material = mat(scene, new Color3(.4, .28, .18), `hdm_${label}`);
    const hw_ = w / 2 + .1, hd_ = d / 2 + .1;
    let doorPos: Vector3;
    switch (dd) {
        case 's': doorPos = new Vector3(px, 0, pz - hd_ - .8); break;
        case 'n': doorPos = new Vector3(px, 0, pz + hd_ + .8); break;
        case 'w': doorPos = new Vector3(px - hw_ - .8, 0, pz); break;
        case 'e': default: doorPos = new Vector3(px + hw_ + .8, 0, pz); break;
    }
    return { collision: { min: new Vector3(px - hw_, 0, pz - hd_), max: new Vector3(px + hw_, h + 1, pz + hd_) }, label, doorPos: doorPos! };
}

/* ── Interior room (remote) ── */
function buildInt(scene: Scene, cx: number, cz: number, w: number, d: number, wallH: number, label: string, ds: 'n' | 's' | 'e' | 'w', dw: number = 1.5): InteriorRoom {
    const WT = .2, hw = w / 2, hd = d / 2; const walls: CollisionBox[] = [];
    const fl = MeshBuilder.CreateGround(`if_${label}`, { width: w + 1, height: d + 1 }, scene);
    fl.position = new Vector3(cx, .01, cz); fl.material = mat(scene, C.iFloor, `ifm_${label}`);
    const addW = (wx: number, wz: number, ww: number, wd: number) => {
        const m = MeshBuilder.CreateBox(`iw_${label}_${walls.length}`, { width: ww, height: wallH, depth: wd }, scene);
        m.position = new Vector3(wx, wallH / 2, wz); m.material = mat(scene, C.iWall, `iwm_${label}_${walls.length}`);
        walls.push({ min: new Vector3(wx - ww / 2, 0, wz - wd / 2), max: new Vector3(wx + ww / 2, wallH, wz + wd / 2) });
    };
    const nz = cz + hd + WT / 2, sz = cz - hd - WT / 2, ex = cx + hw + WT / 2, wx_ = cx - hw - WT / 2, ouW = w + WT * 2, ouD = d + WT * 2;
    const sg = (t: number) => (t - dw) / 2;
    if (ds === 'n') { const s = sg(ouW); addW(cx - hw - WT / 2 + s / 2, nz, s, WT); addW(cx + hw + WT / 2 - s / 2, nz, s, WT); } else addW(cx, nz, ouW, WT);
    if (ds === 's') { const s = sg(ouW); addW(cx - hw - WT / 2 + s / 2, sz, s, WT); addW(cx + hw + WT / 2 - s / 2, sz, s, WT); } else addW(cx, sz, ouW, WT);
    if (ds === 'e') { const s = sg(ouD); addW(ex, cz - hd - WT / 2 + s / 2, WT, s); addW(ex, cz + hd + WT / 2 - s / 2, WT, s); } else addW(ex, cz, WT, ouD);
    if (ds === 'w') { const s = sg(ouD); addW(wx_, cz - hd - WT / 2 + s / 2, WT, s); addW(wx_, cz + hd + WT / 2 - s / 2, WT, s); } else addW(wx_, cz, WT, ouD);
    let eP: Vector3, xP: Vector3;
    switch (ds) {
        case 's': eP = new Vector3(cx, 0, cz - hd + 1.2); xP = new Vector3(cx, 0, cz - hd - .3); break;
        case 'n': eP = new Vector3(cx, 0, cz + hd - 1.2); xP = new Vector3(cx, 0, cz + hd + .3); break;
        case 'w': eP = new Vector3(cx - hw + 1.2, 0, cz); xP = new Vector3(cx - hw - .3, 0, cz); break;
        case 'e': default: eP = new Vector3(cx + hw - 1.2, 0, cz); xP = new Vector3(cx + hw + .3, 0, cz); break;
    }
    const cr = Math.max(w, d) < 8 ? 9 : Math.max(w, d) < 11 ? 13 : 16;
    return {
        label, center: new Vector3(cx, 0, cz), width: w, depth: d, walls, enterPos: eP, exitPos: xP, returnPos: Vector3.Zero(),
        interiorMin: new Vector3(cx - hw, 0, cz - hd), interiorMax: new Vector3(cx + hw, wallH, cz + hd), cameraRadius: cr, doorSide: ds
    };
}

/* ── Room decor ── */
function addDecor(s: Scene, cx: number, cz: number, kind: string) {
    const br = new Color3(.65, .48, .32), lw = new Color3(.78, .6, .42);
    const desk = (x: number, z: number, w: number, d: number) => {
        const t = MeshBuilder.CreateBox(`${kind}_dk`, { width: w, height: .06, depth: d }, s); t.position = new Vector3(x, .5, z); t.material = mat(s, lw, `${kind}_dkm`);
        for (let lx = -1; lx <= 1; lx += 2)for (let lz = -1; lz <= 1; lz += 2) {
            const lg = MeshBuilder.CreateBox(`${kind}_dl${lx}${lz}`, { width: .05, height: .5, depth: .05 }, s);
            lg.position = new Vector3(x + lx * (w / 2 - .08), .25, z + lz * (d / 2 - .08)); lg.material = mat(s, br, `${kind}_dlm${lx}${lz}`);
        }
    };
    const rug = (x: number, z: number, w: number, d: number, c: Color3) => {
        const r = MeshBuilder.CreateGround(`${kind}_rg`, { width: w, height: d }, s); r.position = new Vector3(x, .02, z); r.material = mat(s, c, `${kind}_rgm`);
    };
    switch (kind) {
        case 'npc':
            const bed = MeshBuilder.CreateBox(`${kind}_bed`, { width: 1.2, height: .3, depth: .7 }, s);
            bed.position = new Vector3(cx + 1.5, .15, cz + 1.5); bed.material = mat(s, new Color3(.9, .85, .95), `${kind}_bm`);
            desk(cx - 1.2, cz - 1, .6, .6); rug(cx, cz, 2, 1.5, new Color3(.75, .55, .55)); break;
        case 'shop':
            const cnt = MeshBuilder.CreateBox("sc", { width: 4, height: .8, depth: .8 }, s); cnt.position = new Vector3(cx, .4, cz + 3); cnt.material = mat(s, br, "scm");
            for (let i = 0; i < 3; i++) {
                const sh = MeshBuilder.CreateBox(`ss${i}`, { width: .4, height: 1.5, depth: 2.5 }, s);
                sh.position = new Vector3(cx + 5.5, .75, cz - 3 + i * 3); sh.material = mat(s, br, `ssm${i}`);
            }
            rug(cx, cz, 5, 4, new Color3(.75, .35, .35)); break;
        case 'police':
            desk(cx, cz + 1.5, 2, 1);
            const brd = MeshBuilder.CreateBox("pb", { width: .08, height: 1, depth: 1.2 }, s); brd.position = new Vector3(cx + 3.2, .5, cz); brd.material = mat(s, new Color3(.85, .82, .75), "pbm");
            rug(cx, cz, 3, 3, new Color3(.45, .5, .7)); break;
        case 'post':
            desk(cx, cz + 1.5, 2.5, 1);
            for (let i = 0; i < 4; i++) {
                const mb = MeshBuilder.CreateBox(`mb${i}`, { width: .5, height: .8, depth: .5 }, s);
                mb.position = new Vector3(cx + 2.5, .4, cz - 2 + i * 1.2); mb.material = mat(s, new Color3(.85, .35, .3), `mbm${i}`);
            }
            rug(cx, cz, 3, 3, new Color3(.7, .5, .45)); break;
        case 'hall':
            desk(cx, cz + 2, 3, 1.2);
            for (let i = 0; i < 2; i++) {
                const bs = MeshBuilder.CreateBox(`hbs${i}`, { width: .4, height: 1.5, depth: 2 }, s);
                bs.position = new Vector3(cx + 4, .75, cz - 2 + i * 4); bs.material = mat(s, br, `hbsm${i}`);
            }
            rug(cx, cz, 4, 3.5, new Color3(.6, .55, .48)); break;
    }
}

/* ── Nature ── */
function tree(s: Scene, x: number, z: number, sc: number = 1) {
    const tr = MeshBuilder.CreateCylinder(`tr_${x}_${z}`, { height: 1.5 * sc, diameter: .3 * sc }, s);
    tr.position = new Vector3(x, .75 * sc, z); tr.material = mat(s, C.treeTrunk, `trm${x}_${z}`);
    const lv = MeshBuilder.CreateSphere(`lv_${x}_${z}`, { diameter: 1.6 * sc, segments: 6 }, s);
    lv.position = new Vector3(x, 1.8 * sc, z); lv.material = mat(s, C.treeLeaf, `lvm${x}_${z}`);
}
function flower(s: Scene, x: number, z: number, c: Color3) {
    const p = MeshBuilder.CreateSphere(`fl_${x}_${z}`, { diameter: .22, segments: 6 }, s);
    p.position = new Vector3(x, .3, z); p.material = mat(s, c, `flm_${x}_${z}`);
}

/* ── Garbage Dump (ゴミ捨て場) — 開口部は奥側(+z) ── */
function buildDump(scene: Scene, cx: number, cz: number): CollisionBox[] {
    // 地面（汚れた地面）
    const ground = MeshBuilder.CreateGround("dump_ground", { width: 6, height: 5 }, scene);
    ground.position = new Vector3(cx, 0.02, cz);
    ground.material = mat(scene, new Color3(0.45, 0.42, 0.35), "dump_gnd_mat");

    // フェンス（ワイヤー風）— 奥側(+z)が開放
    const fenceColor = new Color3(0.5, 0.48, 0.45);
    const fenceDefs = [
        { x: cx - 3, z: cz, w: 0.2, d: 5 },   // 左
        { x: cx + 3, z: cz, w: 0.2, d: 5 },   // 右
        { x: cx, z: cz - 2.5, w: 6, d: 0.2 },  // 手前（閉じる）
    ];
    const fenceCollisions: CollisionBox[] = [];
    fenceDefs.forEach((fp, i) => {
        const post = MeshBuilder.CreateBox(`dump_fence_${i}`, { width: fp.w, height: 1.2, depth: fp.d }, scene);
        post.position = new Vector3(fp.x, 0.6, fp.z);
        post.material = mat(scene, fenceColor, `dump_fence_mat_${i}`);
        fenceCollisions.push({
            min: new Vector3(fp.x - fp.w / 2, 0, fp.z - fp.d / 2),
            max: new Vector3(fp.x + fp.w / 2, 1.5, fp.z + fp.d / 2),
        });
    });

    // ゴミ袋（黒い球体）— 手前側に集中
    const bagPositions = [
        [cx - 1.5, cz - 1], [cx + 0.5, cz - 1.5], [cx - 0.5, cz + 0.5],
        [cx + 1.8, cz - 0.5], [cx - 1, cz - 1.8],
    ];
    bagPositions.forEach(([bx, bz], i) => {
        const bag = MeshBuilder.CreateSphere(`dump_bag_${i}`, { diameter: 0.6 + Math.random() * 0.3, segments: 6 }, scene);
        bag.position = new Vector3(bx, 0.25, bz);
        bag.scaling = new Vector3(1, 0.8, 1);
        bag.material = mat(scene, new Color3(0.15, 0.15, 0.18), `dump_bag_mat_${i}`);
    });

    // ゴミ箱（ドラム缶）
    const drums = [[cx + 2, cz + 1], [cx - 2, cz - 0.5]];
    drums.forEach(([dx, dz], i) => {
        const drum = MeshBuilder.CreateCylinder(`dump_drum_${i}`, { height: 0.9, diameter: 0.5, tessellation: 10 }, scene);
        drum.position = new Vector3(dx, 0.45, dz);
        drum.material = mat(scene, new Color3(0.4, 0.35, 0.3), `dump_drum_mat_${i}`);
    });

    // 壊れた木の板
    const plank = MeshBuilder.CreateBox("dump_plank", { width: 1.5, height: 0.05, depth: 0.3 }, scene);
    plank.position = new Vector3(cx + 1, 0.1, cz + 1);
    plank.rotation.y = 0.4;
    plank.material = mat(scene, new Color3(0.5, 0.38, 0.25), "dump_plank_mat");

    // 看板「ゴミ捨て場」— 入口(奥側)の横に配置
    const signPost = MeshBuilder.CreateBox("dump_sign_post", { width: 0.08, height: 1.2, depth: 0.08 }, scene);
    signPost.position = new Vector3(cx - 3.5, 0.6, cz + 2.2);
    signPost.material = mat(scene, new Color3(0.6, 0.5, 0.35), "dump_sign_post_mat");
    const signBoard = MeshBuilder.CreateBox("dump_sign_board", { width: 1.6, height: 0.5, depth: 0.06 }, scene);
    signBoard.position = new Vector3(cx - 3.5, 1.15, cz + 2.2);
    signBoard.material = mat(scene, new Color3(0.85, 0.75, 0.55), "dump_sign_board_mat");

    return fenceCollisions;
}

/* ── Items ── */
function createItems(scene: Scene, dumpCx: number, dumpCz: number): WorldItem[] {
    const items: WorldItem[] = [];
    const pos: [number, number, "shell" | "nut"][] = [
        [7, 2, "shell"], [-3, -6, "shell"], [14, -3, "nut"], [8, -8, "shell"], [4, -18, "nut"], [15, -18, "shell"],
        [25, 2, "nut"], [32, -8, "shell"], [38, 3, "nut"], [42, -18, "shell"], [48, -3, "nut"], [28, -15, "shell"],
        [45, -10, "nut"], [20, -18, "shell"], [35, -20, "nut"], [50, 2, "shell"],
        // ── 拡大エリアの追加アイテム ──
        [60, -5, "shell"], [65, -15, "nut"], [72, 2, "shell"], [55, -25, "nut"],
        [68, -30, "shell"], [75, -10, "nut"], [58, -40, "shell"], [80, -20, "nut"],
        [62, -35, "nut"], [70, -45, "shell"], [78, -8, "shell"], [53, -48, "nut"],
        [40, -30, "shell"], [35, -40, "nut"], [22, -35, "shell"], [15, -45, "nut"],
    ];
    pos.forEach(([x, z, k], i) => {
        if (!isOnIsland(x, z)) return;
        const b = MeshBuilder.CreateSphere(`it${i}`, { diameter: k === "shell" ? .4 : .3, segments: 8 }, scene);
        b.position = new Vector3(x, k === "shell" ? .2 : .15, z);
        if (k === "shell") { b.scaling = new Vector3(1, .6, 1); b.material = mat(scene, C.shell, `sm${i}`); }
        else { b.material = mat(scene, C.nut, `nm${i}`); }
        items.push({ mesh: b, kind: k, collected: false });
    });

    // ── ゴミ捨て場のレアアイテム（30%の確率でスポーン） ──
    const rareSpots: [number, number][] = [
        [dumpCx - 1, dumpCz + 0.5], [dumpCx + 1.2, dumpCz - 0.8], [dumpCx + 0.3, dumpCz + 1.2],
    ];
    rareSpots.forEach(([rx, rz], ri) => {
        if (Math.random() < 0.3) {
            const rare = MeshBuilder.CreateSphere(`rare_${ri}`, { diameter: 0.35, segments: 10 }, scene);
            rare.position = new Vector3(rx, 0.2, rz);
            const rareMat = new StandardMaterial(`rareMat_${ri}`, scene);
            rareMat.diffuseColor = new Color3(1, 0.85, 0.3);
            rareMat.emissiveColor = new Color3(0.4, 0.35, 0.1);
            rareMat.specularColor = new Color3(0.8, 0.7, 0.3);
            rare.material = rareMat;
            items.push({ mesh: rare, kind: "rare", collected: false });
        }
    });

    return items;
}

/* ══════ Main ══════ */
export function createScene(scene: Scene): World {
    scene.clearColor = C.sky;
    const hemi = new HemisphericLight("h", new Vector3(0, 1, .3), scene); hemi.intensity = .85; hemi.groundColor = new Color3(.4, .5, .4);
    const dir = new DirectionalLight("d", new Vector3(-.5, -1, -.6), scene); dir.intensity = .5;
    const { tiles, min, max } = createGround(scene);
    const sea = MeshBuilder.CreateGround("sea", { width: 300, height: 300 }, scene); sea.position.set(40, -.05, -25);
    const sm = mat(scene, C.sea, "seaM"); sm.alpha = .8; sea.material = sm;

    /* ── Exterior buildings (distributed across 9×6 field) ── */
    const houses: House[] = [
        buildExt(scene, 5, 3, 3.5, 3.5, 2.4, C.h1, C.roof, "player_house", "s"),    // 左上エリア
        buildExt(scene, 15, -18, 3, 3, 2.2, C.h2, C.roof, "moko_house", "n"),         // 左中エリア
        buildExt(scene, 40, 3, 3, 3, 2.2, C.h3, C.roof, "haru_house", "s"),           // 中央上
        buildExt(scene, 60, -10, 3, 3, 2.2, C.h4, C.roof, "rin_house", "s"),          // 右上エリア
        buildExt(scene, 25, -40, 3, 3, 2.2, C.h5, C.roof, "pino_house", "n"),         // 左下エリア
        buildExt(scene, 75, -35, 3, 3, 2.2, C.h6, C.roof, "kurumi_house", "s"),       // 右下エリア
        buildExt(scene, 45, -20, 3, 3, 2.2, C.h7, C.roof, "pao_house", "s"),          // 中央
        buildExt(scene, 10, -30, 3, 3, 2.2, C.h8, C.roof, "nami_house", "n"),          // 左下
        buildExt(scene, 65, -47, 3, 3, 2.2, C.h9, C.roof, "chiroru_house", "n"),       // 右下端
    ];
    const shop = buildExt(scene, 25, -5, 4.5, 4.5, 2.5, C.shopW, C.roofShop, "shop", "w");     // 中央左
    const police = buildExt(scene, 55, 3, 3.5, 3.5, 2.4, C.police, C.roofPolice, "police", "s"); // 右上
    const postOff = buildExt(scene, 50, -45, 3.5, 3.5, 2.4, C.post, C.roofPost, "post_office", "n"); // 中央下
    const townHall = buildExt(scene, 78, -18, 5, 5, 2.8, C.hall, C.roofHall, "town_hall", "w");  // 右端

    // Facility signs
    const signAt = (x: number, z: number, label: string) => {
        const p = MeshBuilder.CreateBox(`sp_${label}`, { width: .1, height: 1, depth: .1 }, scene); p.position = new Vector3(x, .5, z); p.material = mat(scene, new Color3(.82, .7, .55), `spm_${label}`);
        const b = MeshBuilder.CreateBox(`sb_${label}`, { width: 1.4, height: .45, depth: .08 }, scene); b.position = new Vector3(x, 1, z); b.material = mat(scene, new Color3(.95, .92, .8), `sbm_${label}`);
    };
    signAt(22, -5, "shop"); signAt(52, 3, "police"); signAt(47, -45, "post"); signAt(74, -18, "hall");

    const outdoorColliders: CollisionBox[] = [
        ...houses.map(h => h.collision), shop.collision, police.collision, postOff.collision, townHall.collision];

    /* ── Interior rooms (remote x=200) ── */
    const interiors: InteriorRoom[] = [
        buildInt(scene, 200, 0, 5, 5, 1.8, "player_house", "s"),
        buildInt(scene, 200, 15, 5, 5, 1.8, "moko_house", "s"),
        buildInt(scene, 200, 30, 5, 5, 1.8, "haru_house", "s"),
        buildInt(scene, 200, 45, 5, 5, 1.8, "rin_house", "s"),
        buildInt(scene, 200, 60, 5, 5, 1.8, "pino_house", "s"),
        buildInt(scene, 200, 75, 5, 5, 1.8, "kurumi_house", "s"),
        buildInt(scene, 200, 180, 5, 5, 1.8, "pao_house", "s"),
        buildInt(scene, 200, 195, 5, 5, 1.8, "nami_house", "s"),
        buildInt(scene, 200, 210, 5, 5, 1.8, "chiroru_house", "s"),
        buildInt(scene, 200, 95, 12, 12, 2, "shop", "w", 2),
        buildInt(scene, 200, 115, 8, 8, 2, "police", "s", 1.5),
        buildInt(scene, 200, 135, 8, 8, 2, "post_office", "s", 1.5),
        buildInt(scene, 200, 158, 10, 10, 2, "town_hall", "w", 2),
    ];
    // Return positions (offset 2 units away from door)
    const setRet = (idx: number, h: House, dd: 'n' | 's' | 'e' | 'w') => {
        const dp = h.doorPos;
        switch (dd) {
            case 's': interiors[idx].returnPos = new Vector3(dp.x, 0, dp.z - 2); break;
            case 'n': interiors[idx].returnPos = new Vector3(dp.x, 0, dp.z + 2); break;
            case 'w': interiors[idx].returnPos = new Vector3(dp.x - 2, 0, dp.z); break;
            case 'e': interiors[idx].returnPos = new Vector3(dp.x + 2, 0, dp.z); break;
        }
    };
    setRet(0, houses[0], 's'); setRet(1, houses[1], 'n'); setRet(2, houses[2], 's');
    setRet(3, houses[3], 's'); setRet(4, houses[4], 'n'); setRet(5, houses[5], 's');
    setRet(6, houses[6], 's'); setRet(7, houses[7], 'n'); setRet(8, houses[8], 'n');
    setRet(9, shop, 'w'); setRet(10, police, 's'); setRet(11, postOff, 'n'); setRet(12, townHall, 'w');

    // Interior decor
    for (let i = 1; i <= 8; i++) addDecor(scene, 200, [15, 30, 45, 60, 75, 180, 195, 210][i - 1], 'npc'); // NPC houses
    addDecor(scene, 200, 95, 'shop');
    addDecor(scene, 200, 115, 'police');
    addDecor(scene, 200, 135, 'post');
    addDecor(scene, 200, 158, 'hall');

    const allWalls: CollisionBox[] = [...outdoorColliders];
    for (const r of interiors) allWalls.push(...r.walls);

    /* ── Garbage Dump (ゴミ捨て場) ── */
    const dumpCx = 70, dumpCz = -40;
    const dumpCols = buildDump(scene, dumpCx, dumpCz);
    allWalls.push(...dumpCols);

    /* ── River (川) — x=35 付近を南北に流れる ── */
    const RIVER_X = 35;
    const RIVER_W = 4;       // 川幅
    const RIVER_LEN = 55;    // 川の長さ
    const RIVER_Z_CENTER = -25;
    const BRIDGE_W = 5;     // 橋の幅（通行可能区間）
    const bridgeZs = [-8, -35]; // 橋の位置(z座標中心)

    // 水面
    const river = MeshBuilder.CreateGround("river", { width: RIVER_W, height: RIVER_LEN }, scene);
    river.position = new Vector3(RIVER_X, 0.01, RIVER_Z_CENTER);
    const riverMat = new StandardMaterial("riverMat", scene);
    riverMat.diffuseColor = new Color3(0.35, 0.6, 0.85);
    riverMat.specularColor = new Color3(0.3, 0.3, 0.4);
    riverMat.alpha = 0.7;
    river.material = riverMat;

    // 川岸のコリジョンウォール（橋の部分は隙間を空ける）
    const riverTopZ = RIVER_Z_CENTER + RIVER_LEN / 2;   // 2.5
    const riverBotZ = RIVER_Z_CENTER - RIVER_LEN / 2;   // -52.5

    // 橋のZ範囲を計算
    const bridgeRanges = bridgeZs.map(bz => ({ lo: bz - BRIDGE_W / 2, hi: bz + BRIDGE_W / 2 }));
    // ソートして下から上に
    bridgeRanges.sort((a, b) => a.lo - b.lo);

    // 左岸(west)と右岸(east)のコリジョンセグメント
    const segments: { z1: number; z2: number }[] = [];
    let curZ = riverBotZ;
    for (const br of bridgeRanges) {
        if (curZ < br.lo) segments.push({ z1: curZ, z2: br.lo });
        curZ = br.hi;
    }
    if (curZ < riverTopZ) segments.push({ z1: curZ, z2: riverTopZ });

    segments.forEach((seg, i) => {
        const segLen = seg.z2 - seg.z1;
        const segCz = (seg.z1 + seg.z2) / 2;
        // 左岸コリジョン
        allWalls.push({
            min: new Vector3(RIVER_X - RIVER_W / 2, 0, seg.z1),
            max: new Vector3(RIVER_X - RIVER_W / 2 + 0.3, 1, seg.z2),
        });
        // 右岸コリジョン
        allWalls.push({
            min: new Vector3(RIVER_X + RIVER_W / 2 - 0.3, 0, seg.z1),
            max: new Vector3(RIVER_X + RIVER_W / 2, 1, seg.z2),
        });
        // 川底コリジョン（水の中を歩けないように — 橋以外の川幅全体をブロック）
        allWalls.push({
            min: new Vector3(RIVER_X - RIVER_W / 2, 0, seg.z1),
            max: new Vector3(RIVER_X + RIVER_W / 2, 0.5, seg.z2),
        });
    });

    // 橋メッシュ
    bridgeZs.forEach((bz, i) => {
        // 橋の板
        const bridgeDeck = MeshBuilder.CreateBox(`bridge_deck_${i}`, { width: RIVER_W + 1.5, height: 0.15, depth: BRIDGE_W }, scene);
        bridgeDeck.position = new Vector3(RIVER_X, 0.12, bz);
        bridgeDeck.material = mat(scene, new Color3(0.55, 0.4, 0.28), `bridge_deck_mat_${i}`);
        // 橋の手すり
        for (const dz of [-BRIDGE_W / 2, BRIDGE_W / 2]) {
            const rail = MeshBuilder.CreateBox(`bridge_rail_${i}_${dz}`, { width: RIVER_W + 1.5, height: 0.6, depth: 0.1 }, scene);
            rail.position = new Vector3(RIVER_X, 0.45, bz + dz);
            rail.material = mat(scene, new Color3(0.5, 0.38, 0.25), `bridge_rail_mat_${i}_${dz}`);
        }
        // 橋の支柱
        for (const dx of [-(RIVER_W / 2 + 0.5), (RIVER_W / 2 + 0.5)]) {
            for (const dz of [-BRIDGE_W / 2 + 0.3, BRIDGE_W / 2 - 0.3]) {
                const post = MeshBuilder.CreateBox(`bridge_post_${i}_${dx}_${dz}`, { width: 0.15, height: 0.8, depth: 0.15 }, scene);
                post.position = new Vector3(RIVER_X + dx, 0.4, bz + dz);
                post.material = mat(scene, new Color3(0.45, 0.35, 0.22), `bridge_post_mat_${i}_${dx}_${dz}`);
            }
        }
    });

    /* ── Trees ── */
    const nearBridge = (tx: number, tz: number) => {
        if (Math.abs(tx - RIVER_X) < 5) return true; // 川の上
        for (const bz of bridgeZs) {
            if (Math.abs(tx - RIVER_X) < 8 && Math.abs(tz - bz) < 5) return true;
        }
        // ゴミ捨て場の周辺
        if (Math.abs(tx - dumpCx) < 6 && Math.abs(tz - dumpCz) < 5) return true;
        return false;
    };
    [[7, 3, 1.2], [-4, -7, .9], [8, -8, 1], [15, 2, .9], [22, -8, 1], [10, -18, .8],
    [28, 3, 1.1], [38, -8, .9], [42, 2, 1], [48, -18, 1], [25, -18, .8],
    [50, -12, .9], [18, -18, 1], [40, 3, .8], [5, -18, 1.1],
    // 拡大エリアの木
    [55, 3, 1.0], [60, -8, 1.1], [65, 2, .9], [72, -12, 1.0], [78, 3, 1.2],
    [58, -20, .8], [64, -28, 1.0], [52, -35, .9], [75, -22, 1.1], [80, -15, .8],
    [68, -38, 1.0], [56, -45, .9], [62, -50, 1.1], [45, -28, .8],
    [22, -32, 1.0], [15, -38, .8], [8, -30, 1.1], [42, -42, .9],
    [78, -45, 1.0], [82, -8, .9], [55, -12, 1.0], [48, -35, .8]].forEach(([x, z, sc]) => {
        if (isOnIsland(x, z) && !nearBridge(x, z)) tree(scene, x, z, sc);
    });

    /* ── Flowers ── */
    const fc = [C.fl1, C.fl2, C.fl3];
    [[5, 1], [1, -5], [-3, -12], [8, -15], [14, -8], [6, 3], [20, 3], [26, -10], [32, -5], [38, -12],
    [44, 1], [48, -8], [30, -18], [22, -15], [35, 1], [42, -20], [50, 1], [12, 3],
    // 拡大エリアの花
    [55, 1], [58, -10], [62, -5], [66, -18], [72, 1], [75, -8], [80, -3],
    [54, -30], [60, -35], [68, -25], [42, -28], [35, -32], [28, -38], [18, -42],
    [48, -42], [72, -48], [78, -35], [65, -45], [82, 1], [8, -35]].forEach(([x, z], i) => {
        if (isOnIsland(x, z)) flower(scene, x, z, fc[i % 3]);
    });

    const items = createItems(scene, dumpCx, dumpCz);

    const camera = new ArcRotateCamera("cam", Math.PI / 4, Math.PI / 3.2, 16, new Vector3(7, 0, -3), scene);
    camera.lowerRadiusLimit = 16; camera.upperRadiusLimit = 16;
    camera.lowerAlphaLimit = camera.alpha; camera.upperAlphaLimit = camera.alpha;
    camera.lowerBetaLimit = camera.beta; camera.upperBetaLimit = camera.beta;

    return {
        groundTiles: tiles, groundMin: min, groundMax: max,
        houses: [...houses, shop, police, postOff, townHall], shop,
        allWalls, interiors, items, camera, sea, state: { currentRoom: null, cooldown: 0, loanLevel: 0 }
    };
}

/* ── House sizes per loan level ── */
const HOUSE_SIZES = [
    { extW: 3.5, extD: 3.5, extH: 2.4, intW: 5, intD: 5 },
    { extW: 5.5, extD: 5.5, extH: 2.6, intW: 7, intD: 7 },
    { extW: 7.5, extD: 7.5, extH: 2.8, intW: 9, intD: 9 },
    { extW: 9.5, extD: 9.5, extH: 3.0, intW: 11, intD: 11 },
];

export function rebuildPlayerHouse(scene: Scene, world: World): void {
    const level = world.state.loanLevel;
    const sizes = HOUSE_SIZES[level];
    const label = "player_house";

    // ── Dispose old player_house meshes ──
    const toDispose = scene.meshes.filter(m =>
        m.name === `hw_${label}` || m.name === `hr_${label}` ||
        m.name === `hrt_${label}` || m.name === `hd_${label}` ||
        m.name.startsWith(`if_${label}`) || m.name.startsWith(`iw_${label}`)
    );
    toDispose.forEach(m => m.dispose(false, true));

    // ── Rebuild exterior (position 5, 3, door south) ──
    const newExt = buildExt(scene, 5, 3, sizes.extW, sizes.extD, sizes.extH, C.h1, C.roof, label, "s");
    world.houses[0] = newExt;

    // ── Rebuild interior (remote position 200, 0) ──
    const newInt = buildInt(scene, 200, 0, sizes.intW, sizes.intD, 1.8, label, "s");
    newInt.returnPos = new Vector3(newExt.doorPos.x, 0, newExt.doorPos.z - 2);
    world.interiors[0] = newInt;

    // ── Rebuild collision array ──
    world.allWalls.length = 0;
    for (const h of world.houses) world.allWalls.push(h.collision);
    for (const r of world.interiors) world.allWalls.push(...r.walls);
}

/* ── Item Respawn (random positions on island) ── */
export function respawnItems(world: World): void {
    for (const item of world.items) {
        if (!item.collected) continue;
        // レアアイテムは30%の確率でリスポーン、通常は100%
        const chance = item.kind === "rare" ? 0.3 : 1.0;
        if (Math.random() < chance) {
            // ランダムな島の上の位置を生成
            const pos = randomIslandPos(world);
            item.mesh.position.x = pos.x;
            item.mesh.position.z = pos.z;
            item.collected = false;
            item.mesh.setEnabled(true);
        }
    }
}

/** 島の上の建物に被らないランダム座標を返す */
function randomIslandPos(world: World): { x: number; z: number } {
    for (let attempt = 0; attempt < 50; attempt++) {
        // TILESからランダムなタイルを選び、その中のランダム座標
        const ti = Math.floor(Math.random() * TILES.length);
        const [gx, gz] = TILES[ti];
        const cx = gx * TILE, cz = -gz * TILE;
        const x = cx - TILE / 2 + Math.random() * TILE;
        const z = cz - TILE / 2 + Math.random() * TILE;
        // 建物との衝突チェック
        let blocked = false;
        for (const h of world.houses) {
            const b = h.collision;
            if (x >= b.min.x - 1 && x <= b.max.x + 1 && z >= b.min.z - 1 && z <= b.max.z + 1) {
                blocked = true; break;
            }
        }
        if (!blocked) return { x, z };
    }
    // フォールバック
    return { x: 7 + Math.random() * 10, z: -3 - Math.random() * 10 };
}

