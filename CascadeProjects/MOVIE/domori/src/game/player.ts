import {
    Scene, MeshBuilder, StandardMaterial, Color3, Vector3,
    Mesh, TransformNode, Quaternion, KeyboardEventTypes,
} from "@babylonjs/core";
import type { World, CollisionBox } from "./createScene";
import { isOnIsland } from "./createScene";

/** 施設退出時に呼ばれるコールバック */
let _onExitInterior: ((world: World) => void) | null = null;
export function setOnExitInterior(cb: (world: World) => void) { _onExitInterior = cb; }

export interface Player {
    root: TransformNode;
    body: Mesh;
    head: Mesh;
    position: Vector3;
    speed: number;
    radius: number;
    keys: { w: boolean; a: boolean; s: boolean; d: boolean; shift: boolean };
    facing: number;
}
function mat(s: Scene, c: Color3, n: string) { const m = new StandardMaterial(n, s); m.diffuseColor = c; m.specularColor = new Color3(.08, .08, .08); return m; }
const SKIN = new Color3(1, .85, .72), SHIRT = new Color3(.55, .72, .92), PANTS = new Color3(.35, .42, .6), SHOE = new Color3(.4, .3, .22), HAIR = new Color3(.35, .22, .15);

/* Camera-relative dirs (α=π/4) */
const CA = Math.PI / 4;
const FX = -Math.sin(CA), FZ = -Math.cos(CA);
const RX = Math.cos(CA), RZ = -Math.sin(CA);

/* Outdoor camera params */
const OUT_BETA = Math.PI / 3.2, OUT_R = 16;
/* Indoor camera params */
const IN_BETA = Math.PI / 5;

export function createPlayer(scene: Scene, world: World): Player {
    const root = new TransformNode("player_root", scene);
    root.position = new Vector3(7, 0, -3);
    world.camera.target.x = 7; world.camera.target.z = -3;

    const body = MeshBuilder.CreateBox("p_body", { width: .6, height: .7, depth: .35 }, scene);
    body.position = new Vector3(0, 1.05, 0); body.material = mat(scene, SHIRT, "shM"); body.parent = root;
    const head = MeshBuilder.CreateSphere("p_head", { diameter: .5, segments: 8 }, scene);
    head.position = new Vector3(0, 1.7, 0); head.material = mat(scene, SKIN, "skM"); head.parent = root;
    const hair = MeshBuilder.CreateSphere("p_hair", { diameter: .52, segments: 8 }, scene);
    hair.position = new Vector3(0, 1.78, -.03); hair.scaling = new Vector3(1, .7, 1); hair.material = mat(scene, HAIR, "haM"); hair.parent = root;
    for (const [sx, n] of [[-0.1, "L"], [0.1, "R"]] as [number, string][]) {
        const e = MeshBuilder.CreateSphere(`p_eye${n}`, { diameter: .08, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.72, .22); e.material = mat(scene, new Color3(.15, .15, .15), `e${n}M`); e.parent = root;
    }
    const mouth = MeshBuilder.CreateBox("p_mouth", { width: .12, height: .03, depth: .02 }, scene);
    mouth.position = new Vector3(0, 1.6, .24); mouth.material = mat(scene, new Color3(.85, .45, .45), "moM"); mouth.parent = root;
    for (const [sx, n] of [[-0.42, "L"], [0.42, "R"]] as [number, string][]) {
        const a = MeshBuilder.CreateBox(`p_arm${n}`, { width: .18, height: .6, depth: .18 }, scene);
        a.position = new Vector3(sx, 1.05, 0); a.material = mat(scene, SKIN, `a${n}M`); a.parent = root;
    }
    for (const [sx, n] of [[-0.14, "L"], [0.14, "R"]] as [number, string][]) {
        const l = MeshBuilder.CreateBox(`p_leg${n}`, { width: .22, height: .55, depth: .22 }, scene);
        l.position = new Vector3(sx, .42, 0); l.material = mat(scene, PANTS, `l${n}M`); l.parent = root;
        const s = MeshBuilder.CreateBox(`p_shoe${n}`, { width: .24, height: .12, depth: .3 }, scene);
        s.position = new Vector3(sx, .06, .04); s.material = mat(scene, SHOE, `s${n}M`); s.parent = root;
    }

    const player: Player = { root, body, head, position: root.position.clone(), speed: .045, radius: .35, keys: { w: false, a: false, s: false, d: false, shift: false }, facing: 0 };

    scene.onKeyboardObservable.add(info => {
        const p = info.type === KeyboardEventTypes.KEYDOWN;
        switch (info.event.key.toLowerCase()) {
            case "w": player.keys.w = p; break; case "a": player.keys.a = p; break;
            case "s": player.keys.s = p; break; case "d": player.keys.d = p; break;
            case "shift": player.keys.shift = p; break;
        }
    });
    return player;
}

function wallOverlap(px: number, pz: number, pr: number, b: CollisionBox): boolean {
    const cx = Math.max(b.min.x, Math.min(px, b.max.x));
    const cz = Math.max(b.min.z, Math.min(pz, b.max.z));
    const dx = px - cx, dz = pz - cz; return dx * dx + dz * dz < pr * pr;
}

/* ── Transition helpers ── */
function teleportPlayer(player: Player, pos: Vector3, world: World) {
    player.position.x = pos.x; player.position.z = pos.z;
    player.root.position.x = pos.x; player.root.position.z = pos.z;
    world.camera.target.x = pos.x; world.camera.target.z = pos.z;
}

function enterInterior(player: Player, world: World, roomLabel: string) {
    const room = world.interiors.find(r => r.label === roomLabel); if (!room) return;
    world.state.currentRoom = roomLabel;
    world.state.cooldown = 30;
    teleportPlayer(player, room.enterPos, world);
    // Camera: more top-down, closer
    const cam = world.camera;
    cam.radius = room.cameraRadius; cam.lowerRadiusLimit = room.cameraRadius; cam.upperRadiusLimit = room.cameraRadius;
    cam.beta = IN_BETA; cam.lowerBetaLimit = IN_BETA; cam.upperBetaLimit = IN_BETA;
}

function exitInterior(player: Player, world: World) {
    const room = world.interiors.find(r => r.label === world.state.currentRoom); if (!room) return;
    world.state.currentRoom = null;
    world.state.cooldown = 30;
    teleportPlayer(player, room.returnPos, world);
    // Restore outdoor camera
    const cam = world.camera;
    cam.radius = OUT_R; cam.lowerRadiusLimit = OUT_R; cam.upperRadiusLimit = OUT_R;
    cam.beta = OUT_BETA; cam.lowerBetaLimit = OUT_BETA; cam.upperBetaLimit = OUT_BETA;
    // コールバック
    if (_onExitInterior) _onExitInterior(world);
}

/* ── Update ── */
export function updatePlayer(player: Player, world: World, _scene: Scene): void {
    // Cooldown
    if (world.state.cooldown > 0) { world.state.cooldown--; return; }

    const { keys } = player;
    let dx = 0, dz = 0;
    if (keys.w) { dx += FX; dz += FZ; } if (keys.s) { dx -= FX; dz -= FZ; }
    if (keys.a) { dx += RX; dz += RZ; } if (keys.d) { dx -= RX; dz -= RZ; }

    // Door zone checks (even if not moving)
    const px = player.position.x, pz = player.position.z;
    if (world.state.currentRoom === null) {
        // Check outdoor door zones (houses array includes all buildings)
        for (const h of world.houses) {
            const d2 = (px - h.doorPos.x) ** 2 + (pz - h.doorPos.z) ** 2;
            if (d2 < 1.2 * 1.2) { enterInterior(player, world, h.label); return; }
        }
    } else {
        // Check indoor exit zone: near the door wall → exit
        const room = world.interiors.find(r => r.label === world.state.currentRoom);
        if (room) {
            let nearDoor = false;
            const margin = 0.8; // trigger distance from interior edge
            switch (room.doorSide) {
                case 's': nearDoor = pz < room.interiorMin.z + margin; break;
                case 'n': nearDoor = pz > room.interiorMax.z - margin; break;
                case 'w': nearDoor = px < room.interiorMin.x + margin; break;
                case 'e': nearDoor = px > room.interiorMax.x - margin; break;
            }
            if (nearDoor) { exitInterior(player, world); return; }
        }
    }

    if (dx === 0 && dz === 0) return;
    const len = Math.sqrt(dx * dx + dz * dz); dx /= len; dz /= len;
    const spd = keys.shift ? player.speed * 2 : player.speed;
    const nx = px + dx * spd, nz = pz + dz * spd;

    player.facing = Math.atan2(dx, dz);
    player.root.rotationQuaternion = Quaternion.FromEulerAngles(0, player.facing, 0);

    // Bounds
    if (world.state.currentRoom === null) {
        if (!isOnIsland(nx, nz)) return;
    } else {
        // Interior bounds (prevent going out of room area + margin)
        const room = world.interiors.find(r => r.label === world.state.currentRoom);
        if (room) {
            const m = 1.5;
            if (nx < room.interiorMin.x - m || nx > room.interiorMax.x + m || nz < room.interiorMin.z - m || nz > room.interiorMax.z + m) return;
        }
    }

    // Wall collision
    for (const w of world.allWalls) { if (wallOverlap(nx, nz, player.radius, w)) return; }

    player.position.x = nx; player.position.z = nz;
    player.root.position.x = nx; player.root.position.z = nz;
    world.camera.target.x = nx; world.camera.target.z = nz;

    // Walk anim
    const t = performance.now() * .008, sw = Math.sin(t) * .3;
    const ms = player.root.getChildMeshes();
    const lL = ms.find(m => m.name === "p_legL"), lR = ms.find(m => m.name === "p_legR");
    const aL = ms.find(m => m.name === "p_armL"), aR = ms.find(m => m.name === "p_armR");
    if (lL) lL.rotation.x = sw; if (lR) lR.rotation.x = -sw;
    if (aL) aL.rotation.x = -sw * .6; if (aR) aR.rotation.x = sw * .6;
}
