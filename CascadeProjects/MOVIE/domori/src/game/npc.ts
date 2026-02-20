import {
    Scene,
    MeshBuilder,
    StandardMaterial,
    Color3,
    Vector3,
    Mesh,
    TransformNode,
} from "@babylonjs/core";
import type { World, CollisionBox } from "./createScene";
import { isOnIsland } from "./createScene";

export interface NPC {
    root: TransformNode;
    position: Vector3;
    name: string;
    kind: "villager" | "shopkeeper" | "facility";
    dialogues: string[];
    // ── Wander state (villagers only) ──
    homePos?: Vector3;
    wanderRadius?: number;
    walkTarget?: Vector3;
    walkSpeed?: number;
    walkPauseUntil?: number;  // timestamp until which NPC pauses
    facing?: number;
}

function mat(scene: Scene, color: Color3, name: string): StandardMaterial {
    const m = new StandardMaterial(name, scene);
    m.diffuseColor = color;
    m.specularColor = new Color3(0.05, 0.05, 0.05);
    return m;
}

// ── モコ（ウサギ風の2足歩行動物）──
function createMoko(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_moko", scene);
    root.position = pos.clone();

    const BODY_COL = new Color3(0.95, 0.88, 0.85);
    const INNER_EAR = new Color3(0.95, 0.72, 0.75);
    const BELLY = new Color3(1, 0.95, 0.92);
    const NOSE = new Color3(0.95, 0.6, 0.65);

    // Body
    const body = MeshBuilder.CreateBox("moko_body", { width: 0.55, height: 0.65, depth: 0.4 }, scene);
    body.position = new Vector3(0, 0.95, 0);
    body.material = mat(scene, BODY_COL, "mokoBodyMat");
    body.parent = root;

    // Belly patch
    const belly = MeshBuilder.CreateBox("moko_belly", { width: 0.35, height: 0.4, depth: 0.05 }, scene);
    belly.position = new Vector3(0, 0.92, 0.22);
    belly.material = mat(scene, BELLY, "mokoBellyMat");
    belly.parent = root;

    // Head
    const head = MeshBuilder.CreateSphere("moko_head", { diameter: 0.55, segments: 8 }, scene);
    head.position = new Vector3(0, 1.55, 0);
    head.material = mat(scene, BODY_COL, "mokoHeadMat");
    head.parent = root;

    // Cheeks (blush)
    const cheekL = MeshBuilder.CreateSphere("moko_cheekL", { diameter: 0.12, segments: 6 }, scene);
    cheekL.position = new Vector3(-0.2, 1.48, 0.2);
    cheekL.material = mat(scene, INNER_EAR, "mokoCheekLMat");
    cheekL.parent = root;

    const cheekR = MeshBuilder.CreateSphere("moko_cheekR", { diameter: 0.12, segments: 6 }, scene);
    cheekR.position = new Vector3(0.2, 1.48, 0.2);
    cheekR.material = mat(scene, INNER_EAR, "mokoCheekRMat");
    cheekR.parent = root;

    // Eyes
    const eyeL = MeshBuilder.CreateSphere("moko_eyeL", { diameter: 0.1, segments: 6 }, scene);
    eyeL.position = new Vector3(-0.12, 1.58, 0.24);
    eyeL.material = mat(scene, new Color3(0.1, 0.1, 0.1), "mokoEyeLMat");
    eyeL.parent = root;

    const eyeR = MeshBuilder.CreateSphere("moko_eyeR", { diameter: 0.1, segments: 6 }, scene);
    eyeR.position = new Vector3(0.12, 1.58, 0.24);
    eyeR.material = mat(scene, new Color3(0.1, 0.1, 0.1), "mokoEyeRMat");
    eyeR.parent = root;

    // Nose
    const nose = MeshBuilder.CreateSphere("moko_nose", { diameter: 0.08, segments: 6 }, scene);
    nose.position = new Vector3(0, 1.52, 0.28);
    nose.material = mat(scene, NOSE, "mokoNoseMat");
    nose.parent = root;

    // Ears (rabbit-style, tall)
    const earL = MeshBuilder.CreateBox("moko_earL", { width: 0.12, height: 0.55, depth: 0.06 }, scene);
    earL.position = new Vector3(-0.12, 2.05, -0.05);
    earL.rotation.z = -0.15;
    earL.material = mat(scene, BODY_COL, "mokoEarLMat");
    earL.parent = root;

    const earLInner = MeshBuilder.CreateBox("moko_earLI", { width: 0.06, height: 0.4, depth: 0.02 }, scene);
    earLInner.position = new Vector3(-0.12, 2.05, -0.02);
    earLInner.rotation.z = -0.15;
    earLInner.material = mat(scene, INNER_EAR, "mokoEarLIMat");
    earLInner.parent = root;

    const earR = MeshBuilder.CreateBox("moko_earR", { width: 0.12, height: 0.55, depth: 0.06 }, scene);
    earR.position = new Vector3(0.12, 2.05, -0.05);
    earR.rotation.z = 0.15;
    earR.material = mat(scene, BODY_COL, "mokoEarRMat");
    earR.parent = root;

    const earRInner = MeshBuilder.CreateBox("moko_earRI", { width: 0.06, height: 0.4, depth: 0.02 }, scene);
    earRInner.position = new Vector3(0.12, 2.05, -0.02);
    earRInner.rotation.z = 0.15;
    earRInner.material = mat(scene, INNER_EAR, "mokoEarRIMat");
    earRInner.parent = root;

    // Arms
    const armL = MeshBuilder.CreateBox("moko_armL", { width: 0.16, height: 0.45, depth: 0.16 }, scene);
    armL.position = new Vector3(-0.4, 0.9, 0);
    armL.material = mat(scene, BODY_COL, "mokoArmLMat");
    armL.parent = root;

    const armR = MeshBuilder.CreateBox("moko_armR", { width: 0.16, height: 0.45, depth: 0.16 }, scene);
    armR.position = new Vector3(0.4, 0.9, 0);
    armR.material = mat(scene, BODY_COL, "mokoArmRMat");
    armR.parent = root;

    // Legs
    const legL = MeshBuilder.CreateBox("moko_legL", { width: 0.2, height: 0.4, depth: 0.2 }, scene);
    legL.position = new Vector3(-0.14, 0.38, 0);
    legL.material = mat(scene, BODY_COL, "mokoLegLMat");
    legL.parent = root;

    const legR = MeshBuilder.CreateBox("moko_legR", { width: 0.2, height: 0.4, depth: 0.2 }, scene);
    legR.position = new Vector3(0.14, 0.38, 0);
    legR.material = mat(scene, BODY_COL, "mokoLegRMat");
    legR.parent = root;

    // Feet (bigger, rabbit style)
    const footL = MeshBuilder.CreateBox("moko_footL", { width: 0.22, height: 0.1, depth: 0.35 }, scene);
    footL.position = new Vector3(-0.14, 0.05, 0.06);
    footL.material = mat(scene, BODY_COL, "mokoFootLMat");
    footL.parent = root;

    const footR = MeshBuilder.CreateBox("moko_footR", { width: 0.22, height: 0.1, depth: 0.35 }, scene);
    footR.position = new Vector3(0.14, 0.05, 0.06);
    footR.material = mat(scene, BODY_COL, "mokoFootRMat");
    footR.parent = root;

    // Tail (fluffy ball)
    const tail = MeshBuilder.CreateSphere("moko_tail", { diameter: 0.2, segments: 6 }, scene);
    tail.position = new Vector3(0, 0.85, -0.25);
    tail.material = mat(scene, new Color3(1, 1, 1), "mokoTailMat");
    tail.parent = root;

    return {
        root,
        position: pos,
        name: "モコ",
        kind: "villager",
        dialogues: [
            "今日もいい天気だね〜！\n海辺でお散歩しない？",
            "この島、貝殻がいっぱい\n落ちてるんだよ♪",
            "あそこのショップ、\n新しい家具が入ったって！",
            "ぴょんぴょん♪\n元気があれば何でもできる！",
        ],
    };
}

// ── ハル（ネコ風の2足歩行動物）──
function createHaru(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_haru", scene);
    root.position = pos.clone();

    const BODY_COL = new Color3(0.85, 0.72, 0.55);
    const STRIPE = new Color3(0.65, 0.5, 0.35);
    const BELLY_COL = new Color3(1, 0.95, 0.88);
    const NOSE_COL = new Color3(0.9, 0.55, 0.55);

    // Body
    const body = MeshBuilder.CreateBox("haru_body", { width: 0.5, height: 0.6, depth: 0.35 }, scene);
    body.position = new Vector3(0, 0.95, 0);
    body.material = mat(scene, BODY_COL, "haruBodyMat");
    body.parent = root;

    // Belly
    const belly = MeshBuilder.CreateBox("haru_belly", { width: 0.3, height: 0.35, depth: 0.05 }, scene);
    belly.position = new Vector3(0, 0.9, 0.19);
    belly.material = mat(scene, BELLY_COL, "haruBellyMat");
    belly.parent = root;

    // Stripes on back
    for (let i = 0; i < 3; i++) {
        const stripe = MeshBuilder.CreateBox(`haru_stripe_${i}`, { width: 0.35, height: 0.06, depth: 0.05 }, scene);
        stripe.position = new Vector3(0, 1.1 - i * 0.12, -0.19);
        stripe.material = mat(scene, STRIPE, `haruStripeMat_${i}`);
        stripe.parent = root;
    }

    // Head
    const head = MeshBuilder.CreateSphere("haru_head", { diameter: 0.5, segments: 8 }, scene);
    head.position = new Vector3(0, 1.5, 0);
    head.scaling = new Vector3(1, 0.9, 1);
    head.material = mat(scene, BODY_COL, "haruHeadMat");
    head.parent = root;

    // Cat ears (triangular boxes)
    const earL = MeshBuilder.CreateBox("haru_earL", { width: 0.16, height: 0.2, depth: 0.06 }, scene);
    earL.position = new Vector3(-0.16, 1.82, 0);
    earL.rotation.z = -0.3;
    earL.material = mat(scene, BODY_COL, "haruEarLMat");
    earL.parent = root;

    const earLInner = MeshBuilder.CreateBox("haru_earLI", { width: 0.08, height: 0.12, depth: 0.02 }, scene);
    earLInner.position = new Vector3(-0.16, 1.82, 0.02);
    earLInner.rotation.z = -0.3;
    earLInner.material = mat(scene, NOSE_COL, "haruEarLIMat");
    earLInner.parent = root;

    const earR = MeshBuilder.CreateBox("haru_earR", { width: 0.16, height: 0.2, depth: 0.06 }, scene);
    earR.position = new Vector3(0.16, 1.82, 0);
    earR.rotation.z = 0.3;
    earR.material = mat(scene, BODY_COL, "haruEarRMat");
    earR.parent = root;

    const earRInner = MeshBuilder.CreateBox("haru_earRI", { width: 0.08, height: 0.12, depth: 0.02 }, scene);
    earRInner.position = new Vector3(0.16, 1.82, 0.02);
    earRInner.rotation.z = 0.3;
    earRInner.material = mat(scene, NOSE_COL, "haruEarRIMat");
    earRInner.parent = root;

    // Eyes
    const eyeL = MeshBuilder.CreateSphere("haru_eyeL", { diameter: 0.1, segments: 6 }, scene);
    eyeL.position = new Vector3(-0.11, 1.52, 0.22);
    eyeL.material = mat(scene, new Color3(0.2, 0.55, 0.2), "haruEyeLMat");
    eyeL.parent = root;

    // Eye pupils
    const pupilL = MeshBuilder.CreateSphere("haru_pupilL", { diameter: 0.05, segments: 6 }, scene);
    pupilL.position = new Vector3(-0.11, 1.52, 0.26);
    pupilL.material = mat(scene, new Color3(0.05, 0.05, 0.05), "haruPupilLMat");
    pupilL.parent = root;

    const eyeR = MeshBuilder.CreateSphere("haru_eyeR", { diameter: 0.1, segments: 6 }, scene);
    eyeR.position = new Vector3(0.11, 1.52, 0.22);
    eyeR.material = mat(scene, new Color3(0.2, 0.55, 0.2), "haruEyeRMat");
    eyeR.parent = root;

    const pupilR = MeshBuilder.CreateSphere("haru_pupilR", { diameter: 0.05, segments: 6 }, scene);
    pupilR.position = new Vector3(0.11, 1.52, 0.26);
    pupilR.material = mat(scene, new Color3(0.05, 0.05, 0.05), "haruPupilRMat");
    pupilR.parent = root;

    // Nose
    const nose = MeshBuilder.CreateSphere("haru_nose", { diameter: 0.07, segments: 6 }, scene);
    nose.position = new Vector3(0, 1.46, 0.26);
    nose.material = mat(scene, NOSE_COL, "haruNoseMat");
    nose.parent = root;

    // Whiskers (thin boxes)
    for (let side = -1; side <= 1; side += 2) {
        for (let j = 0; j < 2; j++) {
            const w = MeshBuilder.CreateBox(`haru_whisker_${side}_${j}`, { width: 0.3, height: 0.015, depth: 0.015 }, scene);
            w.position = new Vector3(side * 0.22, 1.44 - j * 0.05, 0.2);
            w.rotation.z = side * (0.1 + j * 0.1);
            w.material = mat(scene, new Color3(0.3, 0.3, 0.3), `haruWhiskerMat_${side}_${j}`);
            w.parent = root;
        }
    }

    // Arms
    const armL = MeshBuilder.CreateBox("haru_armL", { width: 0.14, height: 0.42, depth: 0.14 }, scene);
    armL.position = new Vector3(-0.36, 0.88, 0);
    armL.material = mat(scene, BODY_COL, "haruArmLMat");
    armL.parent = root;

    const armR = MeshBuilder.CreateBox("haru_armR", { width: 0.14, height: 0.42, depth: 0.14 }, scene);
    armR.position = new Vector3(0.36, 0.88, 0);
    armR.material = mat(scene, BODY_COL, "haruArmRMat");
    armR.parent = root;

    // Legs
    const legL = MeshBuilder.CreateBox("haru_legL", { width: 0.18, height: 0.4, depth: 0.18 }, scene);
    legL.position = new Vector3(-0.13, 0.38, 0);
    legL.material = mat(scene, BODY_COL, "haruLegLMat");
    legL.parent = root;

    const legR = MeshBuilder.CreateBox("haru_legR", { width: 0.18, height: 0.4, depth: 0.18 }, scene);
    legR.position = new Vector3(0.13, 0.38, 0);
    legR.material = mat(scene, BODY_COL, "haruLegRMat");
    legR.parent = root;

    // Feet
    const footL = MeshBuilder.CreateBox("haru_footL", { width: 0.2, height: 0.1, depth: 0.28 }, scene);
    footL.position = new Vector3(-0.13, 0.05, 0.04);
    footL.material = mat(scene, BODY_COL, "haruFootLMat");
    footL.parent = root;

    const footR = MeshBuilder.CreateBox("haru_footR", { width: 0.2, height: 0.1, depth: 0.28 }, scene);
    footR.position = new Vector3(0.13, 0.05, 0.04);
    footR.material = mat(scene, BODY_COL, "haruFootRMat");
    footR.parent = root;

    // Tail (long, curved)
    const tail1 = MeshBuilder.CreateCylinder("haru_tail1", { height: 0.5, diameter: 0.1, tessellation: 8 }, scene);
    tail1.position = new Vector3(0, 0.85, -0.25);
    tail1.rotation.x = -0.5;
    tail1.material = mat(scene, BODY_COL, "haruTail1Mat");
    tail1.parent = root;

    const tail2 = MeshBuilder.CreateCylinder("haru_tail2", { height: 0.35, diameter: 0.08, tessellation: 8 }, scene);
    tail2.position = new Vector3(0, 1.1, -0.4);
    tail2.rotation.x = -1.2;
    tail2.material = mat(scene, STRIPE, "haruTail2Mat");
    tail2.parent = root;

    const tailTip = MeshBuilder.CreateSphere("haru_tailTip", { diameter: 0.12, segments: 6 }, scene);
    tailTip.position = new Vector3(0, 1.25, -0.55);
    tailTip.material = mat(scene, STRIPE, "haruTailTipMat");
    tailTip.parent = root;

    return {
        root,
        position: pos,
        name: "ハル",
        kind: "villager",
        dialogues: [
            "にゃ〜…ちょっと眠いかも…\nお昼寝の時間だにゃ。",
            "あの木の実、おいしそう\nだにゃ〜。取ってきてにゃ♪",
            "この島は静かでいいにゃ。\n都会は苦手だにゃ…",
            "…ふにゃ。魚が食べたいにゃ。\n海に飛び込もうかにゃ。",
        ],
    };
}

// ── たぬき店主 ──
function createTanuki(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_tanuki", scene);
    root.position = pos.clone();

    const BODY_COL = new Color3(0.6, 0.45, 0.3);
    const BELLY_COL = new Color3(0.9, 0.82, 0.7);
    const MASK_COL = new Color3(0.25, 0.2, 0.15);

    // Body (rounder / chubbier)
    const body = MeshBuilder.CreateBox("tanuki_body", { width: 0.7, height: 0.7, depth: 0.5 }, scene);
    body.position = new Vector3(0, 0.95, 0);
    body.material = mat(scene, BODY_COL, "tanukiBodyMat");
    body.parent = root;

    // Belly
    const belly = MeshBuilder.CreateSphere("tanuki_belly", { diameter: 0.5, segments: 8 }, scene);
    belly.position = new Vector3(0, 0.88, 0.18);
    belly.scaling = new Vector3(0.8, 0.9, 0.4);
    belly.material = mat(scene, BELLY_COL, "tanukiBellyMat");
    belly.parent = root;

    // Apron
    const apron = MeshBuilder.CreateBox("tanuki_apron", { width: 0.55, height: 0.5, depth: 0.05 }, scene);
    apron.position = new Vector3(0, 0.85, 0.27);
    apron.material = mat(scene, new Color3(0.3, 0.6, 0.4), "tanukiApronMat");
    apron.parent = root;

    // Head
    const head = MeshBuilder.CreateSphere("tanuki_head", { diameter: 0.55, segments: 8 }, scene);
    head.position = new Vector3(0, 1.55, 0);
    head.material = mat(scene, BODY_COL, "tanukiHeadMat");
    head.parent = root;

    // Face mask pattern (dark around eyes)
    const mask = MeshBuilder.CreateBox("tanuki_mask", { width: 0.45, height: 0.15, depth: 0.05 }, scene);
    mask.position = new Vector3(0, 1.55, 0.27);
    mask.material = mat(scene, MASK_COL, "tanukiMaskMat");
    mask.parent = root;

    // Eyes (white circles + black pupils)
    const eyeWhiteL = MeshBuilder.CreateSphere("tanuki_ewL", { diameter: 0.12, segments: 6 }, scene);
    eyeWhiteL.position = new Vector3(-0.11, 1.56, 0.28);
    eyeWhiteL.material = mat(scene, new Color3(1, 1, 1), "tanukiEWLMat");
    eyeWhiteL.parent = root;

    const eyeL = MeshBuilder.CreateSphere("tanuki_eyeL", { diameter: 0.06, segments: 6 }, scene);
    eyeL.position = new Vector3(-0.11, 1.56, 0.33);
    eyeL.material = mat(scene, new Color3(0.05, 0.05, 0.05), "tanukiEyeLMat");
    eyeL.parent = root;

    const eyeWhiteR = MeshBuilder.CreateSphere("tanuki_ewR", { diameter: 0.12, segments: 6 }, scene);
    eyeWhiteR.position = new Vector3(0.11, 1.56, 0.28);
    eyeWhiteR.material = mat(scene, new Color3(1, 1, 1), "tanukiEWRMat");
    eyeWhiteR.parent = root;

    const eyeR = MeshBuilder.CreateSphere("tanuki_eyeR", { diameter: 0.06, segments: 6 }, scene);
    eyeR.position = new Vector3(0.11, 1.56, 0.33);
    eyeR.material = mat(scene, new Color3(0.05, 0.05, 0.05), "tanukiEyeRMat");
    eyeR.parent = root;

    // Nose
    const nose = MeshBuilder.CreateSphere("tanuki_nose", { diameter: 0.1, segments: 6 }, scene);
    nose.position = new Vector3(0, 1.5, 0.28);
    nose.material = mat(scene, new Color3(0.15, 0.12, 0.1), "tanukiNoseMat");
    nose.parent = root;

    // Mouth (smile)
    const mouth = MeshBuilder.CreateBox("tanuki_mouth", { width: 0.15, height: 0.03, depth: 0.02 }, scene);
    mouth.position = new Vector3(0, 1.44, 0.27);
    mouth.material = mat(scene, new Color3(0.5, 0.3, 0.25), "tanukiMouthMat");
    mouth.parent = root;

    // Ears (small, round)
    const earL = MeshBuilder.CreateSphere("tanuki_earL", { diameter: 0.14, segments: 6 }, scene);
    earL.position = new Vector3(-0.22, 1.78, -0.05);
    earL.material = mat(scene, BODY_COL, "tanukiEarLMat");
    earL.parent = root;

    const earR = MeshBuilder.CreateSphere("tanuki_earR", { diameter: 0.14, segments: 6 }, scene);
    earR.position = new Vector3(0.22, 1.78, -0.05);
    earR.material = mat(scene, BODY_COL, "tanukiEarRMat");
    earR.parent = root;

    // Hat (leaf)
    const hat = MeshBuilder.CreateDisc("tanuki_hat", { radius: 0.25, tessellation: 8 }, scene);
    hat.position = new Vector3(0, 1.85, 0.05);
    hat.rotation.x = -Math.PI / 2.5;
    hat.material = mat(scene, new Color3(0.35, 0.65, 0.3), "tanukiHatMat");
    hat.parent = root;

    // Arms
    const armL = MeshBuilder.CreateBox("tanuki_armL", { width: 0.18, height: 0.4, depth: 0.18 }, scene);
    armL.position = new Vector3(-0.48, 0.9, 0);
    armL.material = mat(scene, BODY_COL, "tanukiArmLMat");
    armL.parent = root;

    const armR = MeshBuilder.CreateBox("tanuki_armR", { width: 0.18, height: 0.4, depth: 0.18 }, scene);
    armR.position = new Vector3(0.48, 0.9, 0);
    armR.material = mat(scene, BODY_COL, "tanukiArmRMat");
    armR.parent = root;

    // Legs (short, stumpy)
    const legL = MeshBuilder.CreateBox("tanuki_legL", { width: 0.22, height: 0.35, depth: 0.22 }, scene);
    legL.position = new Vector3(-0.16, 0.35, 0);
    legL.material = mat(scene, BODY_COL, "tanukiLegLMat");
    legL.parent = root;

    const legR = MeshBuilder.CreateBox("tanuki_legR", { width: 0.22, height: 0.35, depth: 0.22 }, scene);
    legR.position = new Vector3(0.16, 0.35, 0);
    legR.material = mat(scene, BODY_COL, "tanukiLegRMat");
    legR.parent = root;

    // Feet
    const footL = MeshBuilder.CreateBox("tanuki_footL", { width: 0.24, height: 0.1, depth: 0.28 }, scene);
    footL.position = new Vector3(-0.16, 0.05, 0.04);
    footL.material = mat(scene, MASK_COL, "tanukiFootLMat");
    footL.parent = root;

    const footR = MeshBuilder.CreateBox("tanuki_footR", { width: 0.24, height: 0.1, depth: 0.28 }, scene);
    footR.position = new Vector3(0.16, 0.05, 0.04);
    footR.material = mat(scene, MASK_COL, "tanukiFootRMat");
    footR.parent = root;

    // Tail (fluffy, striped)
    const tail = MeshBuilder.CreateCylinder("tanuki_tail", { height: 0.5, diameter: 0.2, tessellation: 8 }, scene);
    tail.position = new Vector3(0, 0.75, -0.35);
    tail.rotation.x = -0.8;
    tail.material = mat(scene, BODY_COL, "tanukiTailMat");
    tail.parent = root;

    // Tail stripes
    for (let i = 0; i < 3; i++) {
        const ring = MeshBuilder.CreateTorus(`tanuki_tring_${i}`, { diameter: 0.2, thickness: 0.03, tessellation: 12 }, scene);
        ring.position = new Vector3(0, 0.65 + i * 0.12, -0.32 - i * 0.06);
        ring.rotation.x = -0.8;
        ring.material = mat(scene, MASK_COL, `tanukiTRingMat_${i}`);
        ring.parent = root;
    }

    return {
        root,
        position: pos,
        name: "たぬきち",
        kind: "shopkeeper",
        dialogues: [
            "いらっしゃい、だなも！\n何か買っていくだなも？",
            "アイテムを売りたいなら\nいつでも歓迎だなも！",
            "新しい家具が入ったなも！\nお家をオシャレにするなも♪",
            "まいど〜！\nまた来てほしいなも！",
        ],
    };
}

// ── リン（キツネ）──
function createRin(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_rin", scene); root.position = pos.clone();
    const BC = new Color3(0.9, 0.55, 0.25), WC = new Color3(1, 0.95, 0.88);
    const body = MeshBuilder.CreateBox("rin_body", { width: 0.5, height: 0.6, depth: 0.35 }, scene);
    body.position = new Vector3(0, 0.95, 0); body.material = mat(scene, BC, "rinBM"); body.parent = root;
    const belly = MeshBuilder.CreateBox("rin_belly", { width: 0.3, height: 0.35, depth: 0.05 }, scene);
    belly.position = new Vector3(0, 0.9, 0.2); belly.material = mat(scene, WC, "rinBlM"); belly.parent = root;
    const head = MeshBuilder.CreateSphere("rin_head", { diameter: 0.5, segments: 8 }, scene);
    head.position = new Vector3(0, 1.5, 0); head.material = mat(scene, BC, "rinHM"); head.parent = root;
    for (const [sx, n] of [[-0.15, "L"], [0.15, "R"]] as [number, string][]) {
        const ear = MeshBuilder.CreateBox(`rin_ear${n}`, { width: 0.1, height: 0.25, depth: 0.06 }, scene);
        ear.position = new Vector3(sx, 1.85, 0); ear.rotation.z = sx < 0 ? -0.2 : 0.2;
        ear.material = mat(scene, BC, `rinE${n}M`); ear.parent = root;
    }
    for (const sx of [-0.1, 0.1]) {
        const e = MeshBuilder.CreateSphere(`rin_e${sx}`, { diameter: 0.08, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.52, 0.22); e.material = mat(scene, new Color3(0.15, 0.12, 0.05), `rinEM${sx}`); e.parent = root;
    }
    const muz = MeshBuilder.CreateBox("rin_muz", { width: 0.2, height: 0.12, depth: 0.15 }, scene);
    muz.position = new Vector3(0, 1.44, 0.2); muz.material = mat(scene, WC, "rinMzM"); muz.parent = root;
    for (const sx of [-0.36, 0.36]) {
        const a = MeshBuilder.CreateBox(`rin_a${sx}`, { width: 0.14, height: 0.4, depth: 0.14 }, scene);
        a.position = new Vector3(sx, 0.88, 0); a.material = mat(scene, BC, `rinAM${sx}`); a.parent = root;
    }
    for (const sx of [-0.13, 0.13]) {
        const l = MeshBuilder.CreateBox(`rin_l${sx}`, { width: 0.18, height: 0.4, depth: 0.18 }, scene);
        l.position = new Vector3(sx, 0.38, 0); l.material = mat(scene, BC, `rinLM${sx}`); l.parent = root;
    }
    const tail = MeshBuilder.CreateSphere("rin_tail", { diameter: 0.55, segments: 8 }, scene);
    tail.position = new Vector3(0, 0.8, -0.35); tail.scaling = new Vector3(0.6, 0.8, 1);
    tail.material = mat(scene, BC, "rinTM"); tail.parent = root;
    const tailT = MeshBuilder.CreateSphere("rin_tt", { diameter: 0.25, segments: 6 }, scene);
    tailT.position = new Vector3(0, 0.6, -0.5); tailT.material = mat(scene, WC, "rinTTM"); tailT.parent = root;
    return {
        root, position: pos, name: "リン", kind: "villager", dialogues: [
            "コンコン！今日もいい天気♪", "ベリーを集めるのが趣味なの〜！",
            "もふもふの尻尾…触りたい？\n…ダメよ！笑", "秋になったら紅葉の葉っぱ\n集めるんだ〜♪",
        ]
    };
}

// ── ピノ（ペンギン）──
function createPino(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_pino", scene); root.position = pos.clone();
    const BK = new Color3(0.15, 0.15, 0.2), WH = new Color3(0.95, 0.95, 0.98), YL = new Color3(0.95, 0.75, 0.2);
    const body = MeshBuilder.CreateBox("pino_body", { width: 0.5, height: 0.55, depth: 0.4 }, scene);
    body.position = new Vector3(0, 0.85, 0); body.material = mat(scene, BK, "pinoBM"); body.parent = root;
    const belly = MeshBuilder.CreateBox("pino_belly", { width: 0.35, height: 0.45, depth: 0.05 }, scene);
    belly.position = new Vector3(0, 0.85, 0.22); belly.material = mat(scene, WH, "pinoBlM"); belly.parent = root;
    const head = MeshBuilder.CreateSphere("pino_head", { diameter: 0.45, segments: 8 }, scene);
    head.position = new Vector3(0, 1.35, 0); head.material = mat(scene, BK, "pinoHM"); head.parent = root;
    const face = MeshBuilder.CreateSphere("pino_face", { diameter: 0.35, segments: 6 }, scene);
    face.position = new Vector3(0, 1.35, 0.1); face.scaling = new Vector3(0.8, 0.8, 0.5);
    face.material = mat(scene, WH, "pinoFM"); face.parent = root;
    for (const sx of [-0.08, 0.08]) {
        const e = MeshBuilder.CreateSphere(`pino_e${sx}`, { diameter: 0.07, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.38, 0.2); e.material = mat(scene, new Color3(0.05, 0.05, 0.05), `pinoEM${sx}`); e.parent = root;
    }
    const beak = MeshBuilder.CreateBox("pino_beak", { width: 0.12, height: 0.06, depth: 0.12 }, scene);
    beak.position = new Vector3(0, 1.3, 0.22); beak.material = mat(scene, YL, "pinoBkM"); beak.parent = root;
    for (const [sx, rz] of [[-0.32, 0.3], [0.32, -0.3]] as [number, number][]) {
        const fl = MeshBuilder.CreateBox(`pino_fl${sx}`, { width: 0.08, height: 0.35, depth: 0.2 }, scene);
        fl.position = new Vector3(sx, 0.85, 0); fl.rotation.z = rz;
        fl.material = mat(scene, BK, `pinoFlM${sx}`); fl.parent = root;
    }
    for (const sx of [-0.1, 0.1]) {
        const l = MeshBuilder.CreateBox(`pino_l${sx}`, { width: 0.14, height: 0.25, depth: 0.14 }, scene);
        l.position = new Vector3(sx, 0.32, 0); l.material = mat(scene, BK, `pinoLM${sx}`); l.parent = root;
        const f = MeshBuilder.CreateBox(`pino_f${sx}`, { width: 0.18, height: 0.08, depth: 0.25 }, scene);
        f.position = new Vector3(sx, 0.04, 0.05); f.material = mat(scene, YL, `pinoFM${sx}`); f.parent = root;
    }
    return {
        root, position: pos, name: "ピノ", kind: "villager", dialogues: [
            "寒い海から来たけど、\nこの島暖かくていいね♪", "泳ぎなら誰にも負けないよ！",
            "お魚のお刺身…最高だよね…", "ペンギンだけど飛びたいなぁ…\nなんてね！",
        ]
    };
}

// ── クルミ（リス）──
function createKurumi(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_kurumi", scene); root.position = pos.clone();
    const BC = new Color3(0.65, 0.42, 0.25), WC = new Color3(0.95, 0.88, 0.78);
    const body = MeshBuilder.CreateBox("kur_body", { width: 0.4, height: 0.45, depth: 0.3 }, scene);
    body.position = new Vector3(0, 0.85, 0); body.material = mat(scene, BC, "kurBM"); body.parent = root;
    const belly = MeshBuilder.CreateBox("kur_belly", { width: 0.25, height: 0.3, depth: 0.05 }, scene);
    belly.position = new Vector3(0, 0.82, 0.17); belly.material = mat(scene, WC, "kurBlM"); belly.parent = root;
    const head = MeshBuilder.CreateSphere("kur_head", { diameter: 0.42, segments: 8 }, scene);
    head.position = new Vector3(0, 1.35, 0); head.material = mat(scene, BC, "kurHM"); head.parent = root;
    for (const sx of [-0.16, 0.16]) {
        const ear = MeshBuilder.CreateSphere(`kur_ear${sx}`, { diameter: 0.16, segments: 6 }, scene);
        ear.position = new Vector3(sx, 1.6, 0); ear.material = mat(scene, BC, `kurEarM${sx}`); ear.parent = root;
    }
    for (const sx of [-0.1, 0.1]) {
        const ew = MeshBuilder.CreateSphere(`kur_ew${sx}`, { diameter: 0.12, segments: 6 }, scene);
        ew.position = new Vector3(sx, 1.38, 0.18); ew.material = mat(scene, new Color3(1, 1, 1), `kurEWM${sx}`); ew.parent = root;
        const e = MeshBuilder.CreateSphere(`kur_e${sx}`, { diameter: 0.07, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.38, 0.23); e.material = mat(scene, new Color3(0.08, 0.05, 0.02), `kurEM${sx}`); e.parent = root;
    }
    for (const sx of [-0.15, 0.15]) {
        const ch = MeshBuilder.CreateSphere(`kur_ch${sx}`, { diameter: 0.14, segments: 6 }, scene);
        ch.position = new Vector3(sx, 1.3, 0.15); ch.material = mat(scene, new Color3(0.9, 0.7, 0.6), `kurChM${sx}`); ch.parent = root;
    }
    for (const sx of [-0.28, 0.28]) {
        const a = MeshBuilder.CreateBox(`kur_a${sx}`, { width: 0.12, height: 0.35, depth: 0.12 }, scene);
        a.position = new Vector3(sx, 0.82, 0); a.material = mat(scene, BC, `kurAM${sx}`); a.parent = root;
    }
    for (const sx of [-0.1, 0.1]) {
        const l = MeshBuilder.CreateBox(`kur_l${sx}`, { width: 0.15, height: 0.3, depth: 0.15 }, scene);
        l.position = new Vector3(sx, 0.3, 0); l.material = mat(scene, BC, `kurLM${sx}`); l.parent = root;
    }
    const tail = MeshBuilder.CreateSphere("kur_tail", { diameter: 0.5, segments: 8 }, scene);
    tail.position = new Vector3(0, 1.1, -0.3); tail.scaling = new Vector3(0.5, 1, 0.7);
    tail.material = mat(scene, BC, "kurTM"); tail.parent = root;
    return {
        root, position: pos, name: "クルミ", kind: "villager", dialogues: [
            "クルミ集め中！\n邪魔しないでね♪", "高い木のてっぺんからの\n景色は最高よ！",
            "冬に備えて貯金…\nじゃなくて貯食中！", "ほっぺにクルミ詰めるの…\nやめられないの♪",
        ]
    };
}

// ── ポチ（イヌ巡査）──
function createPochi(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_pochi", scene); root.position = pos.clone();
    const BC = new Color3(0.55, 0.42, 0.3), UNI = new Color3(0.3, 0.35, 0.55);
    const body = MeshBuilder.CreateBox("po_body", { width: 0.55, height: 0.6, depth: 0.4 }, scene);
    body.position = new Vector3(0, 0.95, 0); body.material = mat(scene, UNI, "poBM"); body.parent = root;
    const head = MeshBuilder.CreateSphere("po_head", { diameter: 0.5, segments: 8 }, scene);
    head.position = new Vector3(0, 1.5, 0); head.material = mat(scene, BC, "poHM"); head.parent = root;
    for (const [sx, n] of [[-0.2, "L"], [0.2, "R"]] as [number, string][]) {
        const ear = MeshBuilder.CreateBox(`po_ear${n}`, { width: 0.12, height: 0.3, depth: 0.08 }, scene);
        ear.position = new Vector3(sx, 1.6, -0.05); ear.rotation.z = sx < 0 ? -0.5 : 0.5; ear.rotation.x = 0.3;
        ear.material = mat(scene, BC, `poE${n}M`); ear.parent = root;
    }
    const muz = MeshBuilder.CreateBox("po_muz", { width: 0.22, height: 0.15, depth: 0.18 }, scene);
    muz.position = new Vector3(0, 1.42, 0.2); muz.material = mat(scene, new Color3(0.92, 0.88, 0.82), "poMzM"); muz.parent = root;
    const nose = MeshBuilder.CreateSphere("po_nose", { diameter: 0.1, segments: 6 }, scene);
    nose.position = new Vector3(0, 1.46, 0.3); nose.material = mat(scene, new Color3(0.12, 0.1, 0.08), "poNM"); nose.parent = root;
    for (const sx of [-0.1, 0.1]) {
        const e = MeshBuilder.CreateSphere(`po_e${sx}`, { diameter: 0.09, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.54, 0.22); e.material = mat(scene, new Color3(0.1, 0.08, 0.05), `poEM${sx}`); e.parent = root;
    }
    const hat = MeshBuilder.CreateCylinder("po_hat", { height: 0.15, diameter: 0.45, tessellation: 12 }, scene);
    hat.position = new Vector3(0, 1.82, 0); hat.material = mat(scene, new Color3(0.25, 0.3, 0.5), "poHatM"); hat.parent = root;
    const badge = MeshBuilder.CreateSphere("po_badge", { diameter: 0.08, segments: 6 }, scene);
    badge.position = new Vector3(0, 1.85, 0.08); badge.material = mat(scene, new Color3(0.95, 0.85, 0.3), "poBadM"); badge.parent = root;
    for (const sx of [-0.4, 0.4]) {
        const a = MeshBuilder.CreateBox(`po_a${sx}`, { width: 0.16, height: 0.45, depth: 0.16 }, scene);
        a.position = new Vector3(sx, 0.88, 0); a.material = mat(scene, UNI, `poAM${sx}`); a.parent = root;
    }
    for (const sx of [-0.14, 0.14]) {
        const l = MeshBuilder.CreateBox(`po_l${sx}`, { width: 0.18, height: 0.4, depth: 0.18 }, scene);
        l.position = new Vector3(sx, 0.35, 0); l.material = mat(scene, UNI, `poLM${sx}`); l.parent = root;
    }
    const tail = MeshBuilder.CreateCylinder("po_tail", { height: 0.35, diameter: 0.08, tessellation: 8 }, scene);
    tail.position = new Vector3(0, 0.85, -0.28); tail.rotation.x = -0.6;
    tail.material = mat(scene, BC, "poTailM"); tail.parent = root;
    return {
        root, position: pos, name: "ポチ巡査", kind: "facility", dialogues: [
            "パトロール中だワン！\n怪しい者はいないワン？", "島の平和は、\nわたしが守るワン！",
            "困ったことがあったら\nいつでも来るワン！", "今日も事件ゼロ！\n平和が一番だワン♪",
        ]
    };
}

// ── ペリー（ペリカン郵便局員）──
function createPerry(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_perry", scene); root.position = pos.clone();
    const WH = new Color3(0.95, 0.92, 0.88), OR = new Color3(0.95, 0.6, 0.25);
    const body = MeshBuilder.CreateBox("pe_body", { width: 0.5, height: 0.6, depth: 0.4 }, scene);
    body.position = new Vector3(0, 0.95, 0); body.material = mat(scene, WH, "peBM"); body.parent = root;
    const head = MeshBuilder.CreateSphere("pe_head", { diameter: 0.48, segments: 8 }, scene);
    head.position = new Vector3(0, 1.5, 0); head.material = mat(scene, WH, "peHM"); head.parent = root;
    const beak = MeshBuilder.CreateBox("pe_beak", { width: 0.2, height: 0.12, depth: 0.35 }, scene);
    beak.position = new Vector3(0, 1.4, 0.3); beak.material = mat(scene, OR, "peBkM"); beak.parent = root;
    const pouch = MeshBuilder.CreateSphere("pe_pouch", { diameter: 0.22, segments: 6 }, scene);
    pouch.position = new Vector3(0, 1.32, 0.25); pouch.scaling = new Vector3(0.8, 0.6, 0.8);
    pouch.material = mat(scene, new Color3(0.9, 0.5, 0.2), "pePchM"); pouch.parent = root;
    for (const sx of [-0.1, 0.1]) {
        const e = MeshBuilder.CreateSphere(`pe_e${sx}`, { diameter: 0.08, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.55, 0.2); e.material = mat(scene, new Color3(0.08, 0.08, 0.08), `peEM${sx}`); e.parent = root;
    }
    const bag = MeshBuilder.CreateBox("pe_bag", { width: 0.35, height: 0.25, depth: 0.12 }, scene);
    bag.position = new Vector3(0.15, 0.85, 0.15); bag.material = mat(scene, new Color3(0.5, 0.35, 0.2), "peBagM"); bag.parent = root;
    for (const [sx, rz] of [[-0.35, 0.2], [0.35, -0.2]] as [number, number][]) {
        const w = MeshBuilder.CreateBox(`pe_w${sx}`, { width: 0.08, height: 0.4, depth: 0.25 }, scene);
        w.position = new Vector3(sx, 0.9, 0); w.rotation.z = rz;
        w.material = mat(scene, WH, `peWM${sx}`); w.parent = root;
    }
    for (const sx of [-0.1, 0.1]) {
        const l = MeshBuilder.CreateBox(`pe_l${sx}`, { width: 0.1, height: 0.35, depth: 0.1 }, scene);
        l.position = new Vector3(sx, 0.35, 0); l.material = mat(scene, OR, `peLM${sx}`); l.parent = root;
    }
    return {
        root, position: pos, name: "ペリー", kind: "facility", dialogues: [
            "お届け物はないペリか〜？", "手紙を書くのは、\n心を届けること、ペリ♪",
            "今日の配達は完了ペリ！", "遠くの友達に手紙、\n書いてみるペリ？",
        ]
    };
}

// ── フクロウ先生（役所）──
function createFukurou(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_fukurou", scene); root.position = pos.clone();
    const BC = new Color3(0.5, 0.42, 0.35), LC = new Color3(0.72, 0.65, 0.55);
    const body = MeshBuilder.CreateSphere("fk_body", { diameter: 0.7, segments: 8 }, scene);
    body.position = new Vector3(0, 0.9, 0); body.scaling = new Vector3(1, 1.1, 0.85);
    body.material = mat(scene, BC, "fkBM"); body.parent = root;
    const belly = MeshBuilder.CreateSphere("fk_belly", { diameter: 0.5, segments: 6 }, scene);
    belly.position = new Vector3(0, 0.85, 0.15); belly.scaling = new Vector3(0.8, 0.9, 0.4);
    belly.material = mat(scene, LC, "fkBlM"); belly.parent = root;
    const head = MeshBuilder.CreateSphere("fk_head", { diameter: 0.55, segments: 8 }, scene);
    head.position = new Vector3(0, 1.5, 0); head.material = mat(scene, BC, "fkHM"); head.parent = root;
    const disc = MeshBuilder.CreateSphere("fk_disc", { diameter: 0.48, segments: 6 }, scene);
    disc.position = new Vector3(0, 1.5, 0.05); disc.scaling = new Vector3(1, 1, 0.5);
    disc.material = mat(scene, LC, "fkDM"); disc.parent = root;
    for (const sx of [-0.12, 0.12]) {
        const ew = MeshBuilder.CreateSphere(`fk_ew${sx}`, { diameter: 0.18, segments: 6 }, scene);
        ew.position = new Vector3(sx, 1.55, 0.2); ew.material = mat(scene, new Color3(0.95, 0.9, 0.3), `fkEWM${sx}`); ew.parent = root;
        const e = MeshBuilder.CreateSphere(`fk_e${sx}`, { diameter: 0.1, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.55, 0.27); e.material = mat(scene, new Color3(0.05, 0.05, 0.05), `fkEM${sx}`); e.parent = root;
    }
    const gl = MeshBuilder.CreateTorus("fk_gl", { diameter: 0.22, thickness: 0.015, tessellation: 12 }, scene);
    gl.position = new Vector3(-0.12, 1.55, 0.25); gl.rotation.y = Math.PI / 2;
    gl.material = mat(scene, new Color3(0.3, 0.3, 0.35), "fkGLM"); gl.parent = root;
    const gr = MeshBuilder.CreateTorus("fk_gr", { diameter: 0.22, thickness: 0.015, tessellation: 12 }, scene);
    gr.position = new Vector3(0.12, 1.55, 0.25); gr.rotation.y = Math.PI / 2;
    gr.material = mat(scene, new Color3(0.3, 0.3, 0.35), "fkGRM"); gr.parent = root;
    const beak = MeshBuilder.CreateBox("fk_beak", { width: 0.08, height: 0.06, depth: 0.1 }, scene);
    beak.position = new Vector3(0, 1.47, 0.25); beak.material = mat(scene, new Color3(0.6, 0.5, 0.3), "fkBkM"); beak.parent = root;
    for (const sx of [-0.18, 0.18]) {
        const tuft = MeshBuilder.CreateBox(`fk_tuft${sx}`, { width: 0.08, height: 0.18, depth: 0.06 }, scene);
        tuft.position = new Vector3(sx, 1.82, 0); tuft.rotation.z = sx < 0 ? -0.2 : 0.2;
        tuft.material = mat(scene, BC, `fkTuftM${sx}`); tuft.parent = root;
    }
    for (const [sx, rz] of [[-0.42, 0.15], [0.42, -0.15]] as [number, number][]) {
        const w = MeshBuilder.CreateBox(`fk_w${sx}`, { width: 0.1, height: 0.4, depth: 0.25 }, scene);
        w.position = new Vector3(sx, 0.9, 0); w.rotation.z = rz;
        w.material = mat(scene, BC, `fkWM${sx}`); w.parent = root;
    }
    for (const sx of [-0.1, 0.1]) {
        const l = MeshBuilder.CreateBox(`fk_l${sx}`, { width: 0.1, height: 0.2, depth: 0.1 }, scene);
        l.position = new Vector3(sx, 0.28, 0); l.material = mat(scene, new Color3(0.5, 0.4, 0.3), `fkLM${sx}`); l.parent = root;
    }
    return {
        root, position: pos, name: "フクロウ先生", kind: "facility", dialogues: [
            "ホッホッホ。町の管理は\nこの老体に任せなさい。", "この島の歴史は…ふむ、\n長くなりそうじゃの。",
            "住民票？…ああ、\nそういえばまだ無いのう。", "何か困ったことがあれば\n相談にのるぞ。",
        ]
    };
}

// ── パオ（ゾウ）──
function createPao(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_pao", scene); root.position = pos.clone();
    const BC = new Color3(0.68, 0.72, 0.78), EC = new Color3(0.6, 0.64, 0.72), WC = new Color3(0.88, 0.85, 0.82);
    // Body (big & round)
    const body = MeshBuilder.CreateBox("pao_body", { width: 0.7, height: 0.7, depth: 0.5 }, scene);
    body.position = new Vector3(0, 0.95, 0); body.material = mat(scene, BC, "paoBM"); body.parent = root;
    const belly = MeshBuilder.CreateBox("pao_belly", { width: 0.45, height: 0.45, depth: 0.05 }, scene);
    belly.position = new Vector3(0, 0.9, 0.27); belly.material = mat(scene, WC, "paoBlM"); belly.parent = root;
    // Head
    const head = MeshBuilder.CreateSphere("pao_head", { diameter: 0.6, segments: 8 }, scene);
    head.position = new Vector3(0, 1.55, 0); head.material = mat(scene, BC, "paoHM"); head.parent = root;
    // Ears (large, round)
    for (const [sx, n] of [[-0.3, "L"], [0.3, "R"]] as [number, string][]) {
        const ear = MeshBuilder.CreateSphere(`pao_ear${n}`, { diameter: 0.35, segments: 6 }, scene);
        ear.position = new Vector3(sx, 1.6, -0.1); ear.scaling = new Vector3(0.5, 0.7, 0.3);
        ear.material = mat(scene, EC, `paoE${n}M`); ear.parent = root;
        const earIn = MeshBuilder.CreateSphere(`pao_earI${n}`, { diameter: 0.2, segments: 6 }, scene);
        earIn.position = new Vector3(sx, 1.6, -0.05); earIn.scaling = new Vector3(0.4, 0.5, 0.2);
        earIn.material = mat(scene, new Color3(0.8, 0.65, 0.65), `paoEI${n}M`); earIn.parent = root;
    }
    // Eyes
    for (const sx of [-0.12, 0.12]) {
        const e = MeshBuilder.CreateSphere(`pao_e${sx}`, { diameter: 0.09, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.6, 0.25); e.material = mat(scene, new Color3(0.1, 0.1, 0.1), `paoEM${sx}`); e.parent = root;
    }
    // Trunk (nose)
    const trunk = MeshBuilder.CreateCylinder("pao_trunk", { height: 0.5, diameterTop: 0.1, diameterBottom: 0.14, tessellation: 8 }, scene);
    trunk.position = new Vector3(0, 1.35, 0.3); trunk.rotation.x = 0.6;
    trunk.material = mat(scene, BC, "paoTrM"); trunk.parent = root;
    const trunkTip = MeshBuilder.CreateSphere("pao_trTip", { diameter: 0.12, segments: 6 }, scene);
    trunkTip.position = new Vector3(0, 1.15, 0.48);
    trunkTip.material = mat(scene, EC, "paoTrTM"); trunkTip.parent = root;
    // Tusks (small)
    for (const sx of [-0.08, 0.08]) {
        const tusk = MeshBuilder.CreateCylinder(`pao_tusk${sx}`, { height: 0.15, diameter: 0.04, tessellation: 6 }, scene);
        tusk.position = new Vector3(sx, 1.38, 0.28); tusk.rotation.x = 0.3;
        tusk.material = mat(scene, new Color3(0.95, 0.92, 0.85), `paoTk${sx}`); tusk.parent = root;
    }
    // Arms
    for (const sx of [-0.48, 0.48]) {
        const a = MeshBuilder.CreateBox(`pao_a${sx}`, { width: 0.18, height: 0.45, depth: 0.18 }, scene);
        a.position = new Vector3(sx, 0.9, 0); a.material = mat(scene, BC, `paoAM${sx}`); a.parent = root;
    }
    // Legs (thick)
    for (const sx of [-0.18, 0.18]) {
        const l = MeshBuilder.CreateBox(`pao_l${sx}`, { width: 0.24, height: 0.4, depth: 0.24 }, scene);
        l.position = new Vector3(sx, 0.35, 0); l.material = mat(scene, BC, `paoLM${sx}`); l.parent = root;
        const f = MeshBuilder.CreateBox(`pao_f${sx}`, { width: 0.26, height: 0.1, depth: 0.28 }, scene);
        f.position = new Vector3(sx, 0.05, 0.02); f.material = mat(scene, EC, `paoFM${sx}`); f.parent = root;
    }
    // Tail
    const tail = MeshBuilder.CreateCylinder("pao_tail", { height: 0.25, diameter: 0.06, tessellation: 6 }, scene);
    tail.position = new Vector3(0, 0.75, -0.3); tail.rotation.x = -0.5;
    tail.material = mat(scene, BC, "paoTailM"); tail.parent = root;
    return {
        root, position: pos, name: "パオ", kind: "villager", dialogues: [
            "パオーン！今日も元気！\n一緒に遊ぼうよ♪", "この鼻で何でも\n嗅ぎ分けられるんだ！",
            "水浴びしたいなぁ…\n海でもいいかな？", "お花の匂い、\n最高だパオ〜♪",
        ]
    };
}

// ── ナミ（シカ）──
function createNami(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_nami", scene); root.position = pos.clone();
    const BC = new Color3(0.82, 0.65, 0.45), WC = new Color3(0.95, 0.9, 0.82), SPOT = new Color3(0.92, 0.82, 0.65);
    // Body
    const body = MeshBuilder.CreateBox("nami_body", { width: 0.45, height: 0.55, depth: 0.35 }, scene);
    body.position = new Vector3(0, 0.95, 0); body.material = mat(scene, BC, "namiBM"); body.parent = root;
    const belly = MeshBuilder.CreateBox("nami_belly", { width: 0.28, height: 0.35, depth: 0.05 }, scene);
    belly.position = new Vector3(0, 0.9, 0.19); belly.material = mat(scene, WC, "namiBlM"); belly.parent = root;
    // Spots on back
    for (let i = 0; i < 4; i++) {
        const spot = MeshBuilder.CreateSphere(`nami_spot${i}`, { diameter: 0.08, segments: 6 }, scene);
        spot.position = new Vector3(-0.1 + (i % 2) * 0.2, 1.05 - Math.floor(i / 2) * 0.15, -0.19);
        spot.material = mat(scene, SPOT, `namiSp${i}`); spot.parent = root;
    }
    // Head
    const head = MeshBuilder.CreateSphere("nami_head", { diameter: 0.48, segments: 8 }, scene);
    head.position = new Vector3(0, 1.5, 0); head.material = mat(scene, BC, "namiHM"); head.parent = root;
    // Antlers
    for (const [sx, n] of [[-0.12, "L"], [0.12, "R"]] as [number, string][]) {
        const a1 = MeshBuilder.CreateCylinder(`nami_ant1${n}`, { height: 0.3, diameter: 0.04, tessellation: 6 }, scene);
        a1.position = new Vector3(sx, 1.85, -0.05); a1.rotation.z = sx < 0 ? -0.2 : 0.2;
        a1.material = mat(scene, new Color3(0.5, 0.38, 0.25), `namiA1${n}`); a1.parent = root;
        const a2 = MeshBuilder.CreateCylinder(`nami_ant2${n}`, { height: 0.15, diameter: 0.03, tessellation: 6 }, scene);
        a2.position = new Vector3(sx * 1.5, 1.95, -0.05); a2.rotation.z = sx < 0 ? -0.8 : 0.8;
        a2.material = mat(scene, new Color3(0.5, 0.38, 0.25), `namiA2${n}`); a2.parent = root;
    }
    // Ears
    for (const [sx, n] of [[-0.2, "L"], [0.2, "R"]] as [number, string][]) {
        const ear = MeshBuilder.CreateBox(`nami_ear${n}`, { width: 0.08, height: 0.18, depth: 0.04 }, scene);
        ear.position = new Vector3(sx, 1.7, 0); ear.rotation.z = sx < 0 ? -0.4 : 0.4;
        ear.material = mat(scene, BC, `namiEar${n}`); ear.parent = root;
    }
    // Eyes (gentle)
    for (const sx of [-0.1, 0.1]) {
        const ew = MeshBuilder.CreateSphere(`nami_ew${sx}`, { diameter: 0.12, segments: 6 }, scene);
        ew.position = new Vector3(sx, 1.53, 0.2); ew.material = mat(scene, new Color3(0.95, 0.92, 0.88), `namiEW${sx}`); ew.parent = root;
        const e = MeshBuilder.CreateSphere(`nami_e${sx}`, { diameter: 0.07, segments: 6 }, scene);
        e.position = new Vector3(sx, 1.53, 0.25); e.material = mat(scene, new Color3(0.25, 0.18, 0.1), `namiE${sx}`); e.parent = root;
    }
    // Nose
    const nose = MeshBuilder.CreateSphere("nami_nose", { diameter: 0.06, segments: 6 }, scene);
    nose.position = new Vector3(0, 1.46, 0.24); nose.material = mat(scene, new Color3(0.3, 0.22, 0.18), "namiNM"); nose.parent = root;
    // Arms
    for (const sx of [-0.32, 0.32]) {
        const a = MeshBuilder.CreateBox(`nami_a${sx}`, { width: 0.12, height: 0.4, depth: 0.12 }, scene);
        a.position = new Vector3(sx, 0.88, 0); a.material = mat(scene, BC, `namiAM${sx}`); a.parent = root;
    }
    // Legs (slender)
    for (const sx of [-0.1, 0.1]) {
        const l = MeshBuilder.CreateBox(`nami_l${sx}`, { width: 0.12, height: 0.45, depth: 0.12 }, scene);
        l.position = new Vector3(sx, 0.35, 0); l.material = mat(scene, BC, `namiLM${sx}`); l.parent = root;
        const h = MeshBuilder.CreateBox(`nami_h${sx}`, { width: 0.08, height: 0.08, depth: 0.12 }, scene);
        h.position = new Vector3(sx, 0.05, 0.02); h.material = mat(scene, new Color3(0.35, 0.28, 0.2), `namiHo${sx}`); h.parent = root;
    }
    // Tail (short)
    const tail = MeshBuilder.CreateSphere("nami_tail", { diameter: 0.12, segments: 6 }, scene);
    tail.position = new Vector3(0, 0.85, -0.22); tail.material = mat(scene, WC, "namiTM"); tail.parent = root;
    return {
        root, position: pos, name: "ナミ", kind: "villager", dialogues: [
            "…今日の風、気持ちいいね。\nゆっくりしていって♪", "森を散歩するのが\n大好きなの。",
            "角のお手入れ、\n毎日かかさないの♪", "花畑でお昼寝…\n最高の贅沢だよね。",
        ]
    };
}

// ── チロル（ハムスター）──
function createChiroru(scene: Scene, pos: Vector3): NPC {
    const root = new TransformNode("npc_chiroru", scene); root.position = pos.clone();
    const BC = new Color3(0.92, 0.78, 0.55), WC = new Color3(1, 0.95, 0.9), STRIPE_C = new Color3(0.7, 0.55, 0.35);
    // Body (small & round)
    const body = MeshBuilder.CreateSphere("chi_body", { diameter: 0.5, segments: 8 }, scene);
    body.position = new Vector3(0, 0.78, 0); body.scaling = new Vector3(1, 0.9, 0.85);
    body.material = mat(scene, BC, "chiBM"); body.parent = root;
    const belly = MeshBuilder.CreateSphere("chi_belly", { diameter: 0.35, segments: 6 }, scene);
    belly.position = new Vector3(0, 0.75, 0.12); belly.scaling = new Vector3(0.8, 0.8, 0.4);
    belly.material = mat(scene, WC, "chiBlM"); belly.parent = root;
    // Dorsal stripe
    const stripe = MeshBuilder.CreateBox("chi_stripe", { width: 0.06, height: 0.3, depth: 0.05 }, scene);
    stripe.position = new Vector3(0, 0.82, -0.2); stripe.material = mat(scene, STRIPE_C, "chiSM"); stripe.parent = root;
    // Head (big for hamster)
    const head = MeshBuilder.CreateSphere("chi_head", { diameter: 0.42, segments: 8 }, scene);
    head.position = new Vector3(0, 1.2, 0); head.material = mat(scene, BC, "chiHM"); head.parent = root;
    // Puffy cheeks
    for (const sx of [-0.18, 0.18]) {
        const ch = MeshBuilder.CreateSphere(`chi_ch${sx}`, { diameter: 0.2, segments: 6 }, scene);
        ch.position = new Vector3(sx, 1.14, 0.1); ch.material = mat(scene, WC, `chiCh${sx}`); ch.parent = root;
    }
    // Ears (small, round)
    for (const sx of [-0.14, 0.14]) {
        const ear = MeshBuilder.CreateSphere(`chi_ear${sx}`, { diameter: 0.12, segments: 6 }, scene);
        ear.position = new Vector3(sx, 1.42, 0); ear.material = mat(scene, BC, `chiEar${sx}`); ear.parent = root;
        const earIn = MeshBuilder.CreateSphere(`chi_earI${sx}`, { diameter: 0.07, segments: 6 }, scene);
        earIn.position = new Vector3(sx, 1.42, 0.03); earIn.material = mat(scene, new Color3(0.9, 0.7, 0.7), `chiEI${sx}`); earIn.parent = root;
    }
    // Eyes (big, cute)
    for (const sx of [-0.08, 0.08]) {
        const ew = MeshBuilder.CreateSphere(`chi_ew${sx}`, { diameter: 0.1, segments: 6 }, scene);
        ew.position = new Vector3(sx, 1.24, 0.18); ew.material = mat(scene, new Color3(0.05, 0.05, 0.05), `chiEW${sx}`); ew.parent = root;
        const eH = MeshBuilder.CreateSphere(`chi_eH${sx}`, { diameter: 0.04, segments: 6 }, scene);
        eH.position = new Vector3(sx + 0.02, 1.26, 0.22); eH.material = mat(scene, new Color3(1, 1, 1), `chiEH${sx}`); eH.parent = root;
    }
    // Nose
    const nose = MeshBuilder.CreateSphere("chi_nose", { diameter: 0.05, segments: 6 }, scene);
    nose.position = new Vector3(0, 1.18, 0.2); nose.material = mat(scene, new Color3(0.9, 0.55, 0.55), "chiNM"); nose.parent = root;
    // Arms (tiny)
    for (const sx of [-0.28, 0.28]) {
        const a = MeshBuilder.CreateBox(`chi_a${sx}`, { width: 0.1, height: 0.25, depth: 0.1 }, scene);
        a.position = new Vector3(sx, 0.72, 0); a.material = mat(scene, BC, `chiAM${sx}`); a.parent = root;
    }
    // Legs (tiny)
    for (const sx of [-0.08, 0.08]) {
        const l = MeshBuilder.CreateBox(`chi_l${sx}`, { width: 0.1, height: 0.18, depth: 0.1 }, scene);
        l.position = new Vector3(sx, 0.28, 0); l.material = mat(scene, BC, `chiLM${sx}`); l.parent = root;
        const f = MeshBuilder.CreateBox(`chi_f${sx}`, { width: 0.12, height: 0.06, depth: 0.14 }, scene);
        f.position = new Vector3(sx, 0.04, 0.02); f.material = mat(scene, BC, `chiFM${sx}`); f.parent = root;
    }
    // Tail (tiny nub)
    const tail = MeshBuilder.CreateSphere("chi_tail", { diameter: 0.08, segments: 6 }, scene);
    tail.position = new Vector3(0, 0.7, -0.22); tail.material = mat(scene, BC, "chiTM"); tail.parent = root;
    return {
        root, position: pos, name: "チロル", kind: "villager", dialogues: [
            "ひまわりの種、おいしい〜！\nほっぺに貯めちゃう♪", "小さいけど元気だけは\n誰にも負けないよ！",
            "回し車がほしいな〜！\n一日中回してたい！", "もぐもぐ…あ、ごめん！\n食べてた〜♪",
        ]
    };
}

// ── Pick a random wander target near home ──
function pickWanderTarget(npc: NPC): Vector3 {
    const home = npc.homePos!;
    const r = npc.wanderRadius!;
    for (let tries = 0; tries < 20; tries++) {
        const angle = Math.random() * Math.PI * 2;
        const dist = Math.random() * r;
        const tx = home.x + Math.cos(angle) * dist;
        const tz = home.z + Math.sin(angle) * dist;
        if (isOnIsland(tx, tz)) return new Vector3(tx, 0, tz);
    }
    return home.clone();
}

// ── NPC wander + idle animation ──
export function animateNPCs(npcs: NPC[], time: number, world: World): void {
    npcs.forEach((npc, i) => {
        // Idle sway (all NPCs)
        const sway = Math.sin(time * 0.002 + i * 1.5) * 0.03;
        const headMesh = npc.root.getChildMeshes().find(m => m.name.includes("head"));
        if (headMesh) { headMesh.rotation.z = Math.sin(time * 0.001 + i * 2) * 0.05; }

        // Wander logic (villagers only)
        if (npc.kind !== "villager" || !npc.homePos) {
            npc.root.position.y = sway;
            return;
        }

        // Pausing?
        if (npc.walkPauseUntil && time < npc.walkPauseUntil) {
            npc.root.position.y = sway;
            return;
        }

        // Need a new target?
        if (!npc.walkTarget) {
            npc.walkTarget = pickWanderTarget(npc);
        }

        const speed = npc.walkSpeed || 0.015;
        const dx = npc.walkTarget.x - npc.position.x;
        const dz = npc.walkTarget.z - npc.position.z;
        const dist = Math.sqrt(dx * dx + dz * dz);

        if (dist < 0.3) {
            // Arrived — pause for 2-5 seconds
            npc.walkTarget = undefined;
            npc.walkPauseUntil = time + 2000 + Math.random() * 3000;
            npc.root.position.y = sway;
            return;
        }

        // Move toward target
        const nx = dx / dist;
        const nz = dz / dist;
        const newX = npc.position.x + nx * speed;
        const newZ = npc.position.z + nz * speed;

        // Check if new position is on island
        if (!isOnIsland(newX, newZ)) {
            npc.walkTarget = undefined;
            npc.walkPauseUntil = time + 1000;
            npc.root.position.y = sway;
            return;
        }

        // Check collision with buildings
        const pr = 0.4;
        let blocked = false;
        for (const box of world.allWalls) {
            if (newX + pr > box.min.x && newX - pr < box.max.x &&
                newZ + pr > box.min.z && newZ - pr < box.max.z) {
                blocked = true;
                break;
            }
        }
        if (blocked) {
            npc.walkTarget = undefined;
            npc.walkPauseUntil = time + 1000;
            npc.root.position.y = sway;
            return;
        }

        // Update position
        npc.position.x = newX;
        npc.position.z = newZ;
        npc.root.position.x = newX;
        npc.root.position.z = newZ;
        npc.root.position.y = sway;

        // Face walking direction
        npc.facing = Math.atan2(nx, nz);
        npc.root.rotation.y = npc.facing;

        // Walking bob animation
        const bob = Math.sin(time * 0.008 + i) * 0.04;
        npc.root.position.y = sway + bob;
    });
}

export function createNPCs(scene: Scene, world: World): NPC[] {
    // Outdoor villagers (near their house positions)
    const moko = createMoko(scene, new Vector3(15, 0, -14));      // near moko_house (15, -18)
    const haru = createHaru(scene, new Vector3(40, 0, 0));         // near haru_house (40, 3)
    const rin = createRin(scene, new Vector3(60, 0, -6));          // near rin_house (60, -10)
    const pino = createPino(scene, new Vector3(25, 0, -36));       // near pino_house (25, -40)
    const kurumi = createKurumi(scene, new Vector3(75, 0, -31));   // near kurumi_house (75, -35)
    const pao = createPao(scene, new Vector3(45, 0, -25));         // near pao_house (45, -20)
    const nami = createNami(scene, new Vector3(10, 0, -35));       // near nami_house (10, -30)
    const chiroru = createChiroru(scene, new Vector3(65, 0, -42)); // near chiroru_house (65, -47)
    // Facility NPCs (inside their buildings at remote x=200)
    const tanuki = createTanuki(scene, new Vector3(200, 0, 97));
    const pochi = createPochi(scene, new Vector3(200, 0, 117));
    const perry = createPerry(scene, new Vector3(200, 0, 137));
    const fukurou = createFukurou(scene, new Vector3(200, 0, 160));

    // Setup wandering for villagers
    const villagers = [moko, haru, rin, pino, kurumi, pao, nami, chiroru];
    villagers.forEach(v => {
        v.homePos = v.position.clone();
        v.wanderRadius = 8;
        v.walkSpeed = 0.012 + Math.random() * 0.008;
        v.walkPauseUntil = performance.now() + Math.random() * 3000; // stagger start
    });

    const npcs = [...villagers, tanuki, pochi, perry, fukurou];
    scene.registerBeforeRender(() => { animateNPCs(npcs, performance.now(), world); });
    return npcs;
}

