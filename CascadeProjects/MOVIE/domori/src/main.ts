import { Engine, Scene, Vector3 } from "@babylonjs/core";
import { createScene, rebuildPlayerHouse, respawnItems } from "./game/createScene";
import { createPlayer, updatePlayer, setOnExitInterior } from "./game/player";
import { createNPCs } from "./game/npc";
import { setupInteraction } from "./game/interact";
import { initUI } from "./ui/ui";
import { setupFurnitureSystem, createFurniture } from "./game/furniture";
import { loadGame } from "./game/save";

const canvas = document.getElementById("renderCanvas") as HTMLCanvasElement;
const engine = new Engine(canvas, true, { adaptToDeviceRatio: true });

const scene = new Scene(engine);

// ── Build world ──
const world = createScene(scene);
const player = createPlayer(scene, world);
const npcs = createNPCs(scene, world);
const ui = initUI();
const furnitureCtx = setupFurnitureSystem(scene, world, player);
const gameState = setupInteraction(scene, player, npcs, world, ui, furnitureCtx);

// ── Register exit-interior callback for item respawn ──
setOnExitInterior((w) => {
    respawnItems(w);
});

// ── Load save data ──
const save = loadGame();
if (save) {
    try {
        gameState.coins = save.coins;
        gameState.inventoryCount = save.inventoryCount;
        gameState.rareCount = save.rareCount;
        gameState.loanLevel = save.loanLevel;
        world.state.loanLevel = save.loanLevel;

        if (save.loanLevel > 0) {
            rebuildPlayerHouse(scene, world);
        }

        // Restore player position
        player.root.position.x = save.playerX;
        player.root.position.z = save.playerZ;
        player.position.x = save.playerX;
        player.position.z = save.playerZ;
        player.facing = save.playerFacing;
        world.camera.target.x = save.playerX;
        world.camera.target.z = save.playerZ;

        // Restore currentRoom (critical: without this, interior positions fail)
        if (save.currentRoom) {
            world.state.currentRoom = save.currentRoom;
            const room = world.interiors.find(r => r.label === save.currentRoom);
            if (room) {
                const cam = world.camera;
                cam.radius = room.cameraRadius;
                cam.lowerRadiusLimit = room.cameraRadius;
                cam.upperRadiusLimit = room.cameraRadius;
                const IN_BETA = Math.PI / 5;
                cam.beta = IN_BETA;
                cam.lowerBetaLimit = IN_BETA;
                cam.upperBetaLimit = IN_BETA;
            }
        }

        // Restore collected items
        if (save.itemsCollected) {
            save.itemsCollected.forEach((collected: boolean, i: number) => {
                if (i < world.items.length && collected) {
                    world.items[i].collected = true;
                    world.items[i].mesh.setEnabled(false);
                }
            });
        }

        // Restore furniture inventory
        if (save.furnitureInventory) {
            furnitureCtx.inventory.length = 0;
            save.furnitureInventory.forEach((e: { kind: string; label: string }) => {
                furnitureCtx.inventory.push({ kind: e.kind, label: e.label });
            });
        }

        // Restore placed furniture
        if (save.placedFurniture && save.placedFurniture.length > 0) {
            for (const f of furnitureCtx.items) {
                f.collider.dispose(false, true);
                f.mesh.dispose(false, true);
            }
            furnitureCtx.items.length = 0;
            save.placedFurniture.forEach((f: { kind: string; label: string; x: number; y: number; z: number; inHouse: string }) => {
                const item = createFurniture(
                    scene, f.kind, f.label,
                    new Vector3(f.x, f.y, f.z), f.inHouse
                );
                furnitureCtx.items.push(item);
            });
        }

        ui.updateHUD(gameState.coins, gameState.inventoryCount, gameState.loanLevel);
        ui.showNotification("💾 セーブデータをロードしました！");
    } catch (err) {
        console.warn("[DOMORI] セーブ復元エラー:", err);
        localStorage.removeItem("domori_save");
        // Reset player to safe outdoor position
        player.root.position.x = 7; player.root.position.z = -3;
        player.position.x = 7; player.position.z = -3;
        world.camera.target.x = 7; world.camera.target.z = -3;
        world.state.currentRoom = null;
    }
}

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
