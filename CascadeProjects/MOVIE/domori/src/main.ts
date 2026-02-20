import { Engine, Scene } from "@babylonjs/core";
import { createScene } from "./game/createScene";
import { createPlayer, updatePlayer } from "./game/player";
import { createNPCs } from "./game/npc";
import { setupInteraction } from "./game/interact";
import { initUI } from "./ui/ui";
import { setupFurnitureSystem } from "./game/furniture";

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
const engine = new Engine(canvas, true, { adaptToDeviceRatio: true });

const scene = new Scene(engine);

// ── Build world ──
const world = createScene(scene);
const player = createPlayer(scene, world);
const npcs = createNPCs(scene, world);
const ui = initUI();
const furnitureCtx = setupFurnitureSystem(scene, world, player);
setupInteraction(scene, player, npcs, world, ui, furnitureCtx);

// ── Game loop ──
scene.registerBeforeRender(() => {
    updatePlayer(player, world, scene);
});

engine.runRenderLoop(() => {
    scene.render();
});

window.addEventListener("resize", () => {
    engine.resize();
});
