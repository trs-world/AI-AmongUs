import {
    Scene,
    MeshBuilder,
    StandardMaterial,
    Color3,
    Vector3,
    Mesh,
    TransformNode,
    KeyboardEventTypes,
} from "@babylonjs/core";
import type { World } from "./createScene";
import type { Player } from "./player";

export interface FurnitureItem {
    mesh: TransformNode;
    collider: Mesh;
    kind: string;
    label: string;
    width: number;
    depth: number;
    inHouse: string; // which house label this belongs to
}

export interface FurnitureContext {
    items: FurnitureItem[];
    pushingKey: boolean;
    grabbedFurniture: FurnitureItem | null;
    inventory: InventoryEntry[];
}

export interface InventoryEntry {
    kind: string;
    label: string;
}

// ── Catalog (buyable furniture) ──
export interface FurnitureCatalog {
    kind: string;
    label: string;
    price: number;
}

export const FURNITURE_CATALOG: FurnitureCatalog[] = [
    { kind: "table", label: "テーブル", price: 30 },
    { kind: "chair", label: "イス", price: 15 },
    { kind: "bookshelf", label: "本棚", price: 45 },
    { kind: "lamp", label: "ランプ", price: 20 },
    { kind: "plant", label: "観葉植物", price: 25 },
    { kind: "bed", label: "ベッド", price: 60 },
    { kind: "dresser", label: "タンス", price: 50 },
    { kind: "sofa", label: "ソファ", price: 55 },
    { kind: "clock", label: "置き時計", price: 35 },
    { kind: "rug", label: "ラグ", price: 40 },
    { kind: "tv", label: "テレビ", price: 70 },
    { kind: "kitchen", label: "キッチン台", price: 80 },
    { kind: "aquarium", label: "水槽", price: 65 },
    { kind: "fireplace", label: "暖炉", price: 90 },
    { kind: "piano", label: "ピアノ", price: 100 },
];

function mat(scene: Scene, color: Color3, name: string): StandardMaterial {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = color;
    m.specularColor = new Color3(0.05, 0.05, 0.05);
    return m;
}

// ── Build furniture mesh ──
function buildFurnitureMesh(scene: Scene, kind: string, pos: Vector3, id: string): { root: TransformNode; collider: Mesh; w: number; d: number } {
    const root = new TransformNode(`furn_${id}`, scene);
    root.position = pos.clone();

    let w = 0.8, d = 0.6;

    switch (kind) {
        case "bed": {
            w = 1.2; d = 0.7;
            // Frame
            const frame = MeshBuilder.CreateBox(`bed_frame_${id}`, { width: 1.2, height: 0.25, depth: 0.7 }, scene);
            frame.position = new Vector3(0, 0.125, 0);
            frame.material = mat(scene, new Color3(0.7, 0.5, 0.35), `bedFrameMat_${id}`);
            frame.parent = root;
            // Mattress
            const mattress = MeshBuilder.CreateBox(`bed_mat_${id}`, { width: 1.1, height: 0.12, depth: 0.65 }, scene);
            mattress.position = new Vector3(0, 0.31, 0);
            mattress.material = mat(scene, new Color3(0.9, 0.85, 0.95), `bedMatMat_${id}`);
            mattress.parent = root;
            // Pillow
            const pillow = MeshBuilder.CreateBox(`bed_pillow_${id}`, { width: 0.35, height: 0.1, depth: 0.3 }, scene);
            pillow.position = new Vector3(-0.35, 0.42, 0);
            pillow.material = mat(scene, new Color3(1, 1, 0.92), `bedPillowMat_${id}`);
            pillow.parent = root;
            // Blanket
            const blanket = MeshBuilder.CreateBox(`bed_blanket_${id}`, { width: 0.65, height: 0.08, depth: 0.6 }, scene);
            blanket.position = new Vector3(0.15, 0.38, 0);
            blanket.material = mat(scene, new Color3(0.6, 0.75, 0.9), `bedBlanketMat_${id}`);
            blanket.parent = root;
            // Headboard
            const headboard = MeshBuilder.CreateBox(`bed_hb_${id}`, { width: 0.08, height: 0.5, depth: 0.7 }, scene);
            headboard.position = new Vector3(-0.6, 0.25, 0);
            headboard.material = mat(scene, new Color3(0.65, 0.45, 0.3), `bedHBMat_${id}`);
            headboard.parent = root;
            break;
        }
        case "dresser": {
            w = 0.7; d = 0.45;
            // Main body
            const body = MeshBuilder.CreateBox(`dresser_body_${id}`, { width: 0.7, height: 0.8, depth: 0.45 }, scene);
            body.position = new Vector3(0, 0.4, 0);
            body.material = mat(scene, new Color3(0.65, 0.48, 0.32), `dresserBodyMat_${id}`);
            body.parent = root;
            // Drawers (3)
            for (let i = 0; i < 3; i++) {
                const drawer = MeshBuilder.CreateBox(`dresser_drawer_${id}_${i}`, { width: 0.6, height: 0.18, depth: 0.05 }, scene);
                drawer.position = new Vector3(0, 0.18 + i * 0.25, 0.24);
                drawer.material = mat(scene, new Color3(0.75, 0.58, 0.4), `dresserDrawerMat_${id}_${i}`);
                drawer.parent = root;
                // Knob
                const knob = MeshBuilder.CreateSphere(`dresser_knob_${id}_${i}`, { diameter: 0.06, segments: 6 }, scene);
                knob.position = new Vector3(0, 0.18 + i * 0.25, 0.28);
                knob.material = mat(scene, new Color3(0.85, 0.75, 0.5), `dresserKnobMat_${id}_${i}`);
                knob.parent = root;
            }
            break;
        }
        case "table": {
            w = 0.8; d = 0.8;
            // Tabletop
            const top = MeshBuilder.CreateBox(`table_top_${id}`, { width: 0.8, height: 0.06, depth: 0.8 }, scene);
            top.position = new Vector3(0, 0.5, 0);
            top.material = mat(scene, new Color3(0.78, 0.6, 0.42), `tableTopMat_${id}`);
            top.parent = root;
            // Legs
            for (let lx = -1; lx <= 1; lx += 2) {
                for (let lz = -1; lz <= 1; lz += 2) {
                    const leg = MeshBuilder.CreateBox(`table_leg_${id}_${lx}_${lz}`, { width: 0.06, height: 0.5, depth: 0.06 }, scene);
                    leg.position = new Vector3(lx * 0.32, 0.25, lz * 0.32);
                    leg.material = mat(scene, new Color3(0.65, 0.48, 0.32), `tableLegMat_${id}_${lx}_${lz}`);
                    leg.parent = root;
                }
            }
            break;
        }
        case "chair": {
            w = 0.4; d = 0.4;
            const seat = MeshBuilder.CreateBox(`chair_seat_${id}`, { width: 0.4, height: 0.05, depth: 0.4 }, scene);
            seat.position = new Vector3(0, 0.35, 0);
            seat.material = mat(scene, new Color3(0.72, 0.55, 0.38), `chairSeatMat_${id}`);
            seat.parent = root;
            // Backrest
            const back = MeshBuilder.CreateBox(`chair_back_${id}`, { width: 0.38, height: 0.35, depth: 0.05 }, scene);
            back.position = new Vector3(0, 0.55, -0.18);
            back.material = mat(scene, new Color3(0.72, 0.55, 0.38), `chairBackMat_${id}`);
            back.parent = root;
            // Legs
            for (let lx = -1; lx <= 1; lx += 2) {
                for (let lz = -1; lz <= 1; lz += 2) {
                    const leg = MeshBuilder.CreateBox(`chair_leg_${id}_${lx}_${lz}`, { width: 0.04, height: 0.35, depth: 0.04 }, scene);
                    leg.position = new Vector3(lx * 0.15, 0.175, lz * 0.15);
                    leg.material = mat(scene, new Color3(0.6, 0.44, 0.3), `chairLegMat_${id}_${lx}_${lz}`);
                    leg.parent = root;
                }
            }
            break;
        }
        case "bookshelf": {
            w = 0.8; d = 0.35;
            const body = MeshBuilder.CreateBox(`bs_body_${id}`, { width: 0.8, height: 1.0, depth: 0.35 }, scene);
            body.position = new Vector3(0, 0.5, 0);
            body.material = mat(scene, new Color3(0.62, 0.45, 0.3), `bsBodyMat_${id}`);
            body.parent = root;
            // Books (colored blocks)
            const bookColors = [
                new Color3(0.85, 0.35, 0.35),
                new Color3(0.35, 0.55, 0.85),
                new Color3(0.4, 0.75, 0.4),
                new Color3(0.85, 0.75, 0.35),
                new Color3(0.7, 0.4, 0.7),
            ];
            for (let row = 0; row < 3; row++) {
                for (let b = 0; b < 3; b++) {
                    const bk = MeshBuilder.CreateBox(`book_${id}_${row}_${b}`, { width: 0.12 + Math.random() * 0.05, height: 0.22, depth: 0.2 }, scene);
                    bk.position = new Vector3(-0.22 + b * 0.22, 0.2 + row * 0.32, 0.02);
                    bk.material = mat(scene, bookColors[(row * 3 + b) % bookColors.length], `bookMat_${id}_${row}_${b}`);
                    bk.parent = root;
                }
            }
            break;
        }
        case "lamp": {
            w = 0.3; d = 0.3;
            // Base
            const base = MeshBuilder.CreateCylinder(`lamp_base_${id}`, { height: 0.08, diameter: 0.25, tessellation: 12 }, scene);
            base.position = new Vector3(0, 0.04, 0);
            base.material = mat(scene, new Color3(0.5, 0.4, 0.3), `lampBaseMat_${id}`);
            base.parent = root;
            // Pole
            const pole = MeshBuilder.CreateCylinder(`lamp_pole_${id}`, { height: 0.6, diameter: 0.04, tessellation: 8 }, scene);
            pole.position = new Vector3(0, 0.38, 0);
            pole.material = mat(scene, new Color3(0.6, 0.5, 0.35), `lampPoleMat_${id}`);
            pole.parent = root;
            // Shade
            const shade = MeshBuilder.CreateCylinder(`lamp_shade_${id}`, { height: 0.25, diameterTop: 0.15, diameterBottom: 0.3, tessellation: 12 }, scene);
            shade.position = new Vector3(0, 0.78, 0);
            const shadeMat = mat(scene, new Color3(1, 0.95, 0.75), `lampShadeMat_${id}`);
            shadeMat.alpha = 0.85;
            shade.material = shadeMat;
            shade.parent = root;
            break;
        }
        case "plant": {
            w = 0.35; d = 0.35;
            // Pot
            const pot = MeshBuilder.CreateCylinder(`plant_pot_${id}`, { height: 0.25, diameterTop: 0.3, diameterBottom: 0.2, tessellation: 10 }, scene);
            pot.position = new Vector3(0, 0.125, 0);
            pot.material = mat(scene, new Color3(0.8, 0.5, 0.35), `plantPotMat_${id}`);
            pot.parent = root;
            // Soil
            const soil = MeshBuilder.CreateDisc(`plant_soil_${id}`, { radius: 0.12, tessellation: 8 }, scene);
            soil.position = new Vector3(0, 0.26, 0);
            soil.rotation.x = Math.PI / 2;
            soil.material = mat(scene, new Color3(0.4, 0.3, 0.2), `plantSoilMat_${id}`);
            soil.parent = root;
            // Leaves
            for (let l = 0; l < 5; l++) {
                const leaf = MeshBuilder.CreateSphere(`plant_leaf_${id}_${l}`, { diameter: 0.22, segments: 6 }, scene);
                const angle = (l / 5) * Math.PI * 2;
                leaf.position = new Vector3(Math.cos(angle) * 0.1, 0.4 + Math.random() * 0.15, Math.sin(angle) * 0.1);
                leaf.scaling = new Vector3(0.8, 1, 0.8);
                leaf.material = mat(scene, new Color3(0.3 + Math.random() * 0.15, 0.65 + Math.random() * 0.1, 0.3), `plantLeafMat_${id}_${l}`);
                leaf.parent = root;
            }
            break;
        }
        case "sofa": {
            w = 1.0; d = 0.5;
            // seat
            const sfSeat = MeshBuilder.CreateBox(`sofa_seat_${id}`, { width: 1.0, height: 0.2, depth: 0.5 }, scene);
            sfSeat.position = new Vector3(0, 0.2, 0);
            sfSeat.material = mat(scene, new Color3(0.75, 0.35, 0.35), `sofaSeatMat_${id}`);
            sfSeat.parent = root;
            // back
            const sfBack = MeshBuilder.CreateBox(`sofa_back_${id}`, { width: 1.0, height: 0.35, depth: 0.12 }, scene);
            sfBack.position = new Vector3(0, 0.48, -0.2);
            sfBack.material = mat(scene, new Color3(0.7, 0.3, 0.3), `sofaBackMat_${id}`);
            sfBack.parent = root;
            // armrests
            for (const sx of [-0.48, 0.48]) {
                const arm = MeshBuilder.CreateBox(`sofa_arm_${id}_${sx}`, { width: 0.1, height: 0.3, depth: 0.5 }, scene);
                arm.position = new Vector3(sx, 0.35, 0);
                arm.material = mat(scene, new Color3(0.7, 0.3, 0.3), `sofaArmMat_${id}_${sx}`);
                arm.parent = root;
            }
            // cushions
            for (const cx of [-0.25, 0.25]) {
                const cush = MeshBuilder.CreateBox(`sofa_cush_${id}_${cx}`, { width: 0.35, height: 0.08, depth: 0.35 }, scene);
                cush.position = new Vector3(cx, 0.34, 0.02);
                cush.material = mat(scene, new Color3(0.85, 0.45, 0.45), `sofaCushMat_${id}_${cx}`);
                cush.parent = root;
            }
            break;
        }
        case "clock": {
            w = 0.25; d = 0.25;
            // base
            const clkBase = MeshBuilder.CreateCylinder(`clock_base_${id}`, { height: 0.05, diameter: 0.2, tessellation: 10 }, scene);
            clkBase.position = new Vector3(0, 0.025, 0);
            clkBase.material = mat(scene, new Color3(0.5, 0.38, 0.28), `clockBaseMat_${id}`);
            clkBase.parent = root;
            // body
            const clkBody = MeshBuilder.CreateCylinder(`clock_body_${id}`, { height: 0.5, diameter: 0.15, tessellation: 10 }, scene);
            clkBody.position = new Vector3(0, 0.3, 0);
            clkBody.material = mat(scene, new Color3(0.6, 0.45, 0.32), `clockBodyMat_${id}`);
            clkBody.parent = root;
            // face
            const clkFace = MeshBuilder.CreateCylinder(`clock_face_${id}`, { height: 0.04, diameter: 0.25, tessellation: 16 }, scene);
            clkFace.position = new Vector3(0, 0.58, 0);
            clkFace.material = mat(scene, new Color3(0.95, 0.92, 0.85), `clockFaceMat_${id}`);
            clkFace.parent = root;
            // top knob
            const clkKnob = MeshBuilder.CreateSphere(`clock_knob_${id}`, { diameter: 0.08, segments: 6 }, scene);
            clkKnob.position = new Vector3(0, 0.64, 0);
            clkKnob.material = mat(scene, new Color3(0.85, 0.7, 0.4), `clockKnobMat_${id}`);
            clkKnob.parent = root;
            break;
        }
        case "rug": {
            w = 1.2; d = 0.8;
            // flat rug
            const rugMesh = MeshBuilder.CreateBox(`rug_${id}`, { width: 1.2, height: 0.03, depth: 0.8 }, scene);
            rugMesh.position = new Vector3(0, 0.015, 0);
            rugMesh.material = mat(scene, new Color3(0.7, 0.45, 0.55), `rugMat_${id}`);
            rugMesh.parent = root;
            // border stripe
            const rugBorder = MeshBuilder.CreateBox(`rug_border_${id}`, { width: 1.1, height: 0.035, depth: 0.7 }, scene);
            rugBorder.position = new Vector3(0, 0.018, 0);
            rugBorder.material = mat(scene, new Color3(0.85, 0.6, 0.65), `rugBorderMat_${id}`);
            rugBorder.parent = root;
            // center pattern
            const rugCenter = MeshBuilder.CreateBox(`rug_center_${id}`, { width: 0.4, height: 0.04, depth: 0.3 }, scene);
            rugCenter.position = new Vector3(0, 0.02, 0);
            rugCenter.material = mat(scene, new Color3(0.95, 0.8, 0.7), `rugCenterMat_${id}`);
            rugCenter.parent = root;
            break;
        }
        case "tv": {
            w = 0.8; d = 0.25;
            // stand
            const tvStand = MeshBuilder.CreateBox(`tv_stand_${id}`, { width: 0.6, height: 0.35, depth: 0.25 }, scene);
            tvStand.position = new Vector3(0, 0.175, 0);
            tvStand.material = mat(scene, new Color3(0.3, 0.28, 0.25), `tvStandMat_${id}`);
            tvStand.parent = root;
            // screen
            const tvScreen = MeshBuilder.CreateBox(`tv_screen_${id}`, { width: 0.75, height: 0.45, depth: 0.04 }, scene);
            tvScreen.position = new Vector3(0, 0.58, 0);
            tvScreen.material = mat(scene, new Color3(0.12, 0.12, 0.15), `tvScreenMat_${id}`);
            tvScreen.parent = root;
            // bezel
            const tvBezel = MeshBuilder.CreateBox(`tv_bezel_${id}`, { width: 0.8, height: 0.5, depth: 0.03 }, scene);
            tvBezel.position = new Vector3(0, 0.58, -0.02);
            tvBezel.material = mat(scene, new Color3(0.2, 0.2, 0.22), `tvBezelMat_${id}`);
            tvBezel.parent = root;
            break;
        }
        case "kitchen": {
            w = 1.0; d = 0.5;
            // counter
            const counter = MeshBuilder.CreateBox(`kit_counter_${id}`, { width: 1.0, height: 0.6, depth: 0.5 }, scene);
            counter.position = new Vector3(0, 0.3, 0);
            counter.material = mat(scene, new Color3(0.85, 0.82, 0.78), `kitCounterMat_${id}`);
            counter.parent = root;
            // top surface
            const kitTop = MeshBuilder.CreateBox(`kit_top_${id}`, { width: 1.0, height: 0.04, depth: 0.5 }, scene);
            kitTop.position = new Vector3(0, 0.62, 0);
            kitTop.material = mat(scene, new Color3(0.6, 0.58, 0.55), `kitTopMat_${id}`);
            kitTop.parent = root;
            // sink (indent)
            const sink = MeshBuilder.CreateBox(`kit_sink_${id}`, { width: 0.3, height: 0.05, depth: 0.25 }, scene);
            sink.position = new Vector3(-0.2, 0.59, 0);
            sink.material = mat(scene, new Color3(0.5, 0.5, 0.52), `kitSinkMat_${id}`);
            sink.parent = root;
            // faucet
            const faucet = MeshBuilder.CreateCylinder(`kit_faucet_${id}`, { height: 0.18, diameter: 0.03, tessellation: 8 }, scene);
            faucet.position = new Vector3(-0.2, 0.73, -0.08);
            faucet.material = mat(scene, new Color3(0.7, 0.7, 0.72), `kitFaucetMat_${id}`);
            faucet.parent = root;
            break;
        }
        case "aquarium": {
            w = 0.6; d = 0.3;
            // stand legs
            const aqStand = MeshBuilder.CreateBox(`aq_stand_${id}`, { width: 0.55, height: 0.35, depth: 0.28 }, scene);
            aqStand.position = new Vector3(0, 0.175, 0);
            aqStand.material = mat(scene, new Color3(0.35, 0.32, 0.28), `aqStandMat_${id}`);
            aqStand.parent = root;
            // tank
            const tank = MeshBuilder.CreateBox(`aq_tank_${id}`, { width: 0.55, height: 0.35, depth: 0.28 }, scene);
            tank.position = new Vector3(0, 0.53, 0);
            const tankMat = mat(scene, new Color3(0.4, 0.7, 0.85), `aqTankMat_${id}`);
            tankMat.alpha = 0.5;
            tank.material = tankMat;
            tank.parent = root;
            // gravel
            const gravel = MeshBuilder.CreateBox(`aq_gravel_${id}`, { width: 0.5, height: 0.05, depth: 0.24 }, scene);
            gravel.position = new Vector3(0, 0.38, 0);
            gravel.material = mat(scene, new Color3(0.75, 0.7, 0.55), `aqGravelMat_${id}`);
            gravel.parent = root;
            // fish (2 small spheres)
            for (let fi = 0; fi < 2; fi++) {
                const fish = MeshBuilder.CreateSphere(`aq_fish_${id}_${fi}`, { diameter: 0.06, segments: 6 }, scene);
                fish.position = new Vector3(-0.1 + fi * 0.2, 0.5 + fi * 0.08, 0);
                fish.material = mat(scene, fi === 0 ? new Color3(1, 0.5, 0.2) : new Color3(0.9, 0.3, 0.3), `aqFishMat_${id}_${fi}`);
                fish.parent = root;
            }
            break;
        }
        case "fireplace": {
            w = 0.8; d = 0.4;
            // base
            const fpBase = MeshBuilder.CreateBox(`fp_base_${id}`, { width: 0.8, height: 0.7, depth: 0.4 }, scene);
            fpBase.position = new Vector3(0, 0.35, 0);
            fpBase.material = mat(scene, new Color3(0.55, 0.45, 0.4), `fpBaseMat_${id}`);
            fpBase.parent = root;
            // opening
            const fpOpen = MeshBuilder.CreateBox(`fp_open_${id}`, { width: 0.5, height: 0.4, depth: 0.15 }, scene);
            fpOpen.position = new Vector3(0, 0.28, 0.15);
            fpOpen.material = mat(scene, new Color3(0.15, 0.12, 0.1), `fpOpenMat_${id}`);
            fpOpen.parent = root;
            // chimney
            const chimney = MeshBuilder.CreateBox(`fp_chimney_${id}`, { width: 0.35, height: 0.4, depth: 0.2 }, scene);
            chimney.position = new Vector3(0, 0.9, 0);
            chimney.material = mat(scene, new Color3(0.5, 0.4, 0.35), `fpChimneyMat_${id}`);
            chimney.parent = root;
            // fire glow
            const fire = MeshBuilder.CreateSphere(`fp_fire_${id}`, { diameter: 0.2, segments: 6 }, scene);
            fire.position = new Vector3(0, 0.22, 0.12);
            const fireMat = mat(scene, new Color3(1, 0.6, 0.15), `fpFireMat_${id}`);
            fireMat.emissiveColor = new Color3(1, 0.5, 0.1);
            fire.material = fireMat;
            fire.parent = root;
            break;
        }
        case "piano": {
            w = 1.0; d = 0.5;
            // body
            const piBody = MeshBuilder.CreateBox(`pi_body_${id}`, { width: 1.0, height: 0.6, depth: 0.5 }, scene);
            piBody.position = new Vector3(0, 0.3, 0);
            piBody.material = mat(scene, new Color3(0.12, 0.1, 0.1), `piBodyMat_${id}`);
            piBody.parent = root;
            // keyboard
            const piKeys = MeshBuilder.CreateBox(`pi_keys_${id}`, { width: 0.9, height: 0.03, depth: 0.12 }, scene);
            piKeys.position = new Vector3(0, 0.62, 0.2);
            piKeys.material = mat(scene, new Color3(0.95, 0.93, 0.88), `piKeysMat_${id}`);
            piKeys.parent = root;
            // black keys
            for (let bk = 0; bk < 5; bk++) {
                const blk = MeshBuilder.CreateBox(`pi_bk_${id}_${bk}`, { width: 0.04, height: 0.04, depth: 0.07 }, scene);
                blk.position = new Vector3(-0.35 + bk * 0.18, 0.65, 0.17);
                blk.material = mat(scene, new Color3(0.1, 0.08, 0.08), `piBkMat_${id}_${bk}`);
                blk.parent = root;
            }
            // music stand
            const stand = MeshBuilder.CreateBox(`pi_stand_${id}`, { width: 0.6, height: 0.25, depth: 0.02 }, scene);
            stand.position = new Vector3(0, 0.78, 0.03);
            stand.rotation.x = -0.3;
            stand.material = mat(scene, new Color3(0.15, 0.12, 0.12), `piStandMat_${id}`);
            stand.parent = root;
            break;
        }
        default: {
            // generic box
            const box = MeshBuilder.CreateBox(`furn_box_${id}`, { width: 0.5, height: 0.5, depth: 0.5 }, scene);
            box.position = new Vector3(0, 0.25, 0);
            box.material = mat(scene, new Color3(0.7, 0.6, 0.5), `furnBoxMat_${id}`);
            box.parent = root;
        }
    }

    // invisible collider
    const collider = MeshBuilder.CreateBox(`furn_collider_${id}`, { width: w, height: 1.5, depth: d }, scene);
    collider.position = pos.clone();
    collider.position.y = 0.75;
    collider.isVisible = false;

    return { root, collider, w, d };
}

export function createFurniture(
    scene: Scene,
    kind: string,
    label: string,
    pos: Vector3,
    houseName: string
): FurnitureItem {
    const id = `${kind}_${Math.random().toString(36).slice(2, 6)}`;
    const { root, collider, w, d } = buildFurnitureMesh(scene, kind, pos, id);

    return {
        mesh: root,
        collider,
        kind,
        label,
        width: w,
        depth: d,
        inHouse: houseName,
    };
}

const GRAB_RANGE = 1.5;       // Pを押しながら家具に近づくと掴む距離
const GRAB_RELEASE_RANGE = 3.5; // 掴んだ家具を離す距離（引っ張り中に余裕を持つ）
const MOVE_SPEED = 0.03;
const PULL_FOLLOW_DIST = 1.0;  // 引っ張り時、プレイヤー背後にこの距離で追従
const PULL_LERP = 0.08;        // 追従補間速度（0～1、大きいほど速い）

export function setupFurnitureSystem(scene: Scene, world: World, player: Player): FurnitureContext {
    // Initial furniture in player's house INTERIOR (remote position)
    const playerRoom = world.interiors.find(r => r.label === "player_house")!;
    const cx = playerRoom.center.x;
    const cz = playerRoom.center.z;

    const items: FurnitureItem[] = [
        createFurniture(scene, "bed", "ベッド", new Vector3(cx + 1.2, 0, cz + 1), "player_house"),
        createFurniture(scene, "dresser", "タンス", new Vector3(cx - 1, 0, cz + 1.2), "player_house"),
    ];

    const ctx: FurnitureContext = {
        items,
        pushingKey: false,
        grabbedFurniture: null,
        inventory: [],
    };

    // P key listener
    scene.onKeyboardObservable.add((info) => {
        if (info.event.key.toLowerCase() !== "p") return;
        const pressed = info.type === KeyboardEventTypes.KEYDOWN;
        ctx.pushingKey = pressed;
        // Pキーを離したらグラブ解除
        if (!pressed) {
            ctx.grabbedFurniture = null;
        }
    });

    // Push/Pull logic (every frame)
    scene.registerBeforeRender(() => {
        if (!ctx.pushingKey) return;

        const px = player.position.x;
        const pz = player.position.z;

        // Determine player movement direction from keys
        const CA = Math.PI / 4;
        const FX = -Math.sin(CA), FZ = -Math.cos(CA);
        const RX = Math.cos(CA), RZ = -Math.sin(CA);
        let mdx = 0, mdz = 0;
        if (player.keys.w) { mdx += FX; mdz += FZ; }
        if (player.keys.s) { mdx -= FX; mdz -= FZ; }
        if (player.keys.a) { mdx += RX; mdz += RZ; }
        if (player.keys.d) { mdx -= RX; mdz -= RZ; }
        const mLen = Math.sqrt(mdx * mdx + mdz * mdz);
        if (mLen > 0.01) { mdx /= mLen; mdz /= mLen; }

        // ── グラブ対象の決定 ──
        if (ctx.grabbedFurniture === null) {
            // まだ掴んでいない → 近くの家具を探してグラブ
            let closest: FurnitureItem | null = null;
            let closestDist = GRAB_RANGE;
            for (const furn of ctx.items) {
                const fx = furn.mesh.position.x;
                const fz = furn.mesh.position.z;
                const dist = Math.sqrt((px - fx) ** 2 + (pz - fz) ** 2);
                if (dist < closestDist) {
                    closestDist = dist;
                    closest = furn;
                }
            }
            if (closest) {
                ctx.grabbedFurniture = closest;
            }
        }

        // グラブ中の家具がなければ何もしない
        const furn = ctx.grabbedFurniture;
        if (!furn) return;

        // グラブ中でも離れすぎたら解除
        const fx = furn.mesh.position.x;
        const fz = furn.mesh.position.z;
        const dist = Math.sqrt((px - fx) ** 2 + (pz - fz) ** 2);
        if (dist > GRAB_RELEASE_RANGE) {
            ctx.grabbedFurniture = null;
            return;
        }

        // ── 移動方向の計算 ──
        const toFX = fx - px;
        const toFZ = fz - pz;
        const toFLen = Math.sqrt(toFX * toFX + toFZ * toFZ);
        if (toFLen < 0.01) return;
        const nfx = toFX / toFLen, nfz = toFZ / toFLen;

        let nx: number, nz: number;

        if (mLen < 0.01) {
            // 移動キーを押していない → 押し出す（従来の動作）
            nx = fx + nfx * MOVE_SPEED;
            nz = fz + nfz * MOVE_SPEED;
        } else {
            // 移動方向と家具方向の内積でpush/pullを判定
            const dot = mdx * nfx + mdz * nfz;
            if (dot > 0.2) {
                // 家具に向かって移動 → 押す
                nx = fx + mdx * MOVE_SPEED;
                nz = fz + mdz * MOVE_SPEED;
            } else if (dot < -0.2) {
                // ── 引っ張り：プレイヤーの背後に追従 ──
                // プレイヤーの移動方向の逆側にPULL_FOLLOW_DIST離れた位置が目標
                const targetX = px - mdx * PULL_FOLLOW_DIST;
                const targetZ = pz - mdz * PULL_FOLLOW_DIST;
                // 現在位置から目標位置へ補間（lerp）でスムーズに追従
                nx = fx + (targetX - fx) * PULL_LERP;
                nz = fz + (targetZ - fz) * PULL_LERP;
            } else {
                // 横方向の移動 → 家具も横にスライド追従
                const targetX = px + nfx * PULL_FOLLOW_DIST;
                const targetZ = pz + nfz * PULL_FOLLOW_DIST;
                nx = fx + (targetX - fx) * PULL_LERP;
                nz = fz + (targetZ - fz) * PULL_LERP;
            }
        }

        // Check bounds (stay inside interior room)
        const room = world.interiors.find(r => r.label === furn.inHouse);
        if (room) {
            const margin = 0.3;
            const clampX = Math.max(room.interiorMin.x + margin, Math.min(nx, room.interiorMax.x - margin));
            const clampZ = Math.max(room.interiorMin.z + margin, Math.min(nz, room.interiorMax.z - margin));
            furn.mesh.position.x = clampX;
            furn.mesh.position.z = clampZ;
            furn.collider.position.x = clampX;
            furn.collider.position.z = clampZ;
        }
    });

    return ctx;
}

/* ── 配置判定：前→右→左→後ろの順に試行 ── */
const PLACE_DIST = 1.5;
const FURN_PICKUP_RANGE = 1.2;

function canPlaceAt(
    x: number, z: number, fw: number, fd: number,
    room: { interiorMin: Vector3; interiorMax: Vector3 },
    existingFurniture: FurnitureItem[]
): boolean {
    const margin = 0.3;
    const hw = fw / 2, hd = fd / 2;
    // Room bounds check
    if (x - hw < room.interiorMin.x + margin) return false;
    if (x + hw > room.interiorMax.x - margin) return false;
    if (z - hd < room.interiorMin.z + margin) return false;
    if (z + hd > room.interiorMax.z - margin) return false;
    // Overlap check with existing furniture
    for (const f of existingFurniture) {
        const ex = f.mesh.position.x, ez = f.mesh.position.z;
        const ehw = f.width / 2, ehd = f.depth / 2;
        if (Math.abs(x - ex) < hw + ehw + 0.1 && Math.abs(z - ez) < hd + ehd + 0.1) {
            return false;
        }
    }
    return true;
}

/** Try to place furniture from inventory. Returns true if placed. */
export function placeFurnitureInRoom(
    scene: Scene,
    ctx: FurnitureContext,
    invIndex: number,
    player: { position: Vector3; facing: number },
    world: World
): boolean {
    const room = world.interiors.find(r => r.label === "player_house");
    if (!room) return false;

    const entry = ctx.inventory[invIndex];
    if (!entry) return false;

    // Get furniture dimensions from a temporary build (we need w/d before placing)
    const tempId = `temp_${Math.random().toString(36).slice(2, 6)}`;
    const { w, d, root, collider } = buildFurnitureMesh(scene, entry.kind, Vector3.Zero(), tempId);
    // Dispose the temp mesh immediately - we'll create a real one at the right position
    root.dispose();
    collider.dispose();

    const px = player.position.x, pz = player.position.z;
    const facing = player.facing;

    // 4 directions: front, right, left, behind
    const dirs = [
        { dx: Math.sin(facing), dz: Math.cos(facing) },         // 前
        { dx: Math.sin(facing + Math.PI / 2), dz: Math.cos(facing + Math.PI / 2) },  // 右
        { dx: Math.sin(facing - Math.PI / 2), dz: Math.cos(facing - Math.PI / 2) },  // 左
        { dx: Math.sin(facing + Math.PI), dz: Math.cos(facing + Math.PI) },          // 後ろ
    ];

    for (const dir of dirs) {
        const tx = px + dir.dx * PLACE_DIST;
        const tz = pz + dir.dz * PLACE_DIST;
        if (canPlaceAt(tx, tz, w, d, room, ctx.items)) {
            // Place furniture
            const furn = createFurniture(scene, entry.kind, entry.label, new Vector3(tx, 0, tz), "player_house");
            ctx.items.push(furn);
            ctx.inventory.splice(invIndex, 1);
            return true;
        }
    }
    return false; // nowhere to place
}

/** Pick up nearby furniture into inventory. Returns true if picked up. */
export function pickupNearbyFurniture(
    ctx: FurnitureContext,
    player: { position: Vector3 }
): boolean {
    const px = player.position.x, pz = player.position.z;
    for (let i = 0; i < ctx.items.length; i++) {
        const f = ctx.items[i];
        if (f.inHouse !== "player_house") continue; // only in own house
        const dist = Math.sqrt((px - f.mesh.position.x) ** 2 + (pz - f.mesh.position.z) ** 2);
        if (dist < FURN_PICKUP_RANGE) {
            // Add to inventory
            ctx.inventory.push({ kind: f.kind, label: f.label });
            // Dispose mesh
            f.collider.dispose(false, true);
            f.mesh.dispose(false, true);
            ctx.items.splice(i, 1);
            // Release grab if this was grabbed
            if (ctx.grabbedFurniture === f) ctx.grabbedFurniture = null;
            return true;
        }
    }
    return false;
}
