import { Scene, KeyboardEventTypes, Vector3 } from "@babylonjs/core";
import type { Player } from "./player";
import type { NPC } from "./npc";
import { rebuildPlayerHouse, type World } from "./createScene";
import type { UIContext } from "../ui/ui";
import type { FurnitureContext } from "./furniture";
import { createFurniture, FURNITURE_CATALOG, placeFurnitureInRoom, pickupNearbyFurniture } from "./furniture";
import { saveGame } from "./save";

export interface GameState {
    coins: number;
    inventoryCount: number;
    rareCount: number;
    isTalking: boolean;
    shopOpen: boolean;
    loanLevel: number;
    inventoryOpen: boolean;
}

const INTERACT_RANGE = 2.5;
const ITEM_RANGE = 1.8;
const LOAN_COSTS = [100, 200, 300];

export function setupInteraction(
    scene: Scene,
    player: Player,
    npcs: NPC[],
    world: World,
    ui: UIContext,
    furnitureCtx: FurnitureContext
): GameState {
    const state: GameState = {
        coins: 0,
        inventoryCount: 0,
        rareCount: 0,
        isTalking: false,
        shopOpen: false,
        loanLevel: 0,
        inventoryOpen: false,
    };

    // ── Prompt update every frame ──
    scene.registerBeforeRender(() => {
        if (state.shopOpen || state.isTalking || state.inventoryOpen) {
            ui.hidePrompt();
            return;
        }

        const px = player.position.x;
        const pz = player.position.z;

        // Check items first
        for (const item of world.items) {
            if (item.collected) continue;
            const ix = item.mesh.position.x;
            const iz = item.mesh.position.z;
            const dist = Math.sqrt((px - ix) ** 2 + (pz - iz) ** 2);
            if (dist < ITEM_RANGE) {
                if (item.kind === "rare") {
                    ui.showPrompt("E：✨ お宝を拾う");
                } else {
                    ui.showPrompt("E：拾う");
                }
                return;
            }
        }

        // Check NPCs
        for (const npc of npcs) {
            const dist = Math.sqrt((px - npc.position.x) ** 2 + (pz - npc.position.z) ** 2);
            if (dist < INTERACT_RANGE) {
                if (npc.kind === "shopkeeper") {
                    ui.showPrompt(`E：${npc.name}に話す 🛒`);
                } else {
                    ui.showPrompt(`E：${npc.name}に話す`);
                }
                return;
            }
        }
        // Check furniture nearby (for Z key hint)
        if (world.state.currentRoom === "player_house") {
            for (const f of furnitureCtx.items) {
                if (f.inHouse !== "player_house") continue;
                const dist = Math.sqrt((px - f.mesh.position.x) ** 2 + (pz - f.mesh.position.z) ** 2);
                if (dist < 1.2) {
                    ui.showPrompt("Z：家具を収納");
                    return;
                }
            }
        }

        ui.hidePrompt();
    });

    // ── E key handler ──
    scene.onKeyboardObservable.add((info) => {
        if (info.type !== KeyboardEventTypes.KEYDOWN) return;
        if (info.event.key.toLowerCase() !== "e") return;

        // If shop is open, close it
        if (state.shopOpen) {
            state.shopOpen = false;
            ui.hideShop();
            return;
        }

        // If talking, close bubble
        if (state.isTalking) {
            state.isTalking = false;
            ui.hideSpeech();
            return;
        }

        // If inventory is open, close it
        if (state.inventoryOpen) {
            state.inventoryOpen = false;
            ui.hideInventory();
            return;
        }

        const px = player.position.x;
        const pz = player.position.z;

        // Priority 1: Items
        for (const item of world.items) {
            if (item.collected) continue;
            const ix = item.mesh.position.x;
            const iz = item.mesh.position.z;
            const dist = Math.sqrt((px - ix) ** 2 + (pz - iz) ** 2);
            if (dist < ITEM_RANGE) {
                // Collect
                item.collected = true;
                item.mesh.setEnabled(false);
                if (item.kind === "rare") {
                    state.rareCount++;
                    ui.showSpeech("", "✨ お宝を見つけた！\n高く売れそうだ！");
                    state.isTalking = true;
                } else {
                    state.inventoryCount++;
                }
                ui.updateHUD(state.coins, state.inventoryCount, state.loanLevel);
                return;
            }
        }

        // Priority 2: NPCs
        for (const npc of npcs) {
            const dist = Math.sqrt((px - npc.position.x) ** 2 + (pz - npc.position.z) ** 2);
            if (dist < INTERACT_RANGE) {
                if (npc.kind === "shopkeeper") {
                    // Open shop
                    state.shopOpen = true;
                    ui.showShop(
                        state.coins,
                        state.inventoryCount,
                        // Sell callback
                        () => {
                            if (state.inventoryCount > 0 || state.rareCount > 0) {
                                const normalEarned = state.inventoryCount * 10;
                                const rareEarned = state.rareCount * 50;
                                const earned = normalEarned + rareEarned;
                                let msg = `${earned}コインゲットだなも！`;
                                if (state.rareCount > 0) {
                                    msg += `\nお宝が${state.rareCount}個！すごいなも✨`;
                                }
                                state.coins += earned;
                                state.inventoryCount = 0;
                                state.rareCount = 0;
                                ui.updateHUD(state.coins, state.inventoryCount, state.loanLevel);
                                ui.showSpeech(npc.name, msg);
                                state.isTalking = true;
                                state.shopOpen = false;
                                ui.hideShop();
                            }
                        },
                        // Buy callback
                        (catalogIndex: number) => {
                            const catalog = FURNITURE_CATALOG[catalogIndex];
                            if (state.coins >= catalog.price) {
                                state.coins -= catalog.price;
                                ui.updateHUD(state.coins, state.inventoryCount, state.loanLevel);
                                // Add to inventory (not placed yet)
                                furnitureCtx.inventory.push({ kind: catalog.kind, label: catalog.label });
                                ui.showSpeech(npc.name, `${catalog.label}をお届けだなも！\n持ち物に入れたなも♪`);
                                state.isTalking = true;
                                state.shopOpen = false;
                                ui.hideShop();
                            } else {
                                ui.showSpeech(npc.name, "コインが足りないなも…\nもっとアイテムを集めるなも！");
                                state.isTalking = true;
                                state.shopOpen = false;
                                ui.hideShop();
                            }
                        }
                    );
                } else if (npc.name === "フクロウ先生") {
                    // ── Loan payment at town hall ──
                    if (state.loanLevel >= 3) {
                        ui.showSpeech(npc.name, "ローンは全て完済じゃ！\n立派な家になったのう。");
                    } else {
                        const cost = LOAN_COSTS[state.loanLevel];
                        if (state.coins >= cost) {
                            state.coins -= cost;
                            state.loanLevel++;
                            world.state.loanLevel = state.loanLevel;
                            rebuildPlayerHouse(scene, world);
                            ui.updateHUD(state.coins, state.inventoryCount, state.loanLevel);
                            ui.showSpeech(npc.name, `${cost}コインのローンを返済したぞ！\nお家が大きくなったのう♪`);
                        } else {
                            ui.showSpeech(npc.name, `ローンの返済には${cost}コイン\n必要じゃよ。がんばるのじゃ！`);
                        }
                    }
                    state.isTalking = true;
                } else {
                    // Regular NPC dialogue
                    const dialogue = npc.dialogues[Math.floor(Math.random() * npc.dialogues.length)];
                    ui.showSpeech(npc.name, dialogue);
                    state.isTalking = true;
                }
                return;
            }
        }
    });

    // ── O key handler (Inventory) ──
    scene.onKeyboardObservable.add((info) => {
        if (info.type !== KeyboardEventTypes.KEYDOWN) return;
        if (info.event.key.toLowerCase() !== "o") return;

        if (state.inventoryOpen) {
            state.inventoryOpen = false;
            ui.hideInventory();
            return;
        }
        if (state.shopOpen || state.isTalking) return;

        const inPlayerHouse = world.state.currentRoom === "player_house";
        state.inventoryOpen = true;

        const showInv = () => {
            ui.showInventory(
                furnitureCtx.inventory,
                inPlayerHouse,
                (index: number) => {
                    if (!inPlayerHouse) return;
                    const placed = placeFurnitureInRoom(scene, furnitureCtx, index, player, world);
                    if (placed) {
                        // Refresh the inventory UI
                        ui.hideInventory();
                        if (furnitureCtx.inventory.length > 0) {
                            showInv();
                        } else {
                            state.inventoryOpen = false;
                        }
                    } else {
                        ui.hideSpeech();
                        ui.showSpeech("", "この場所には置けないよ");
                        state.isTalking = true;
                        state.inventoryOpen = false;
                        ui.hideInventory();
                    }
                },
                () => { state.inventoryOpen = false; }
            );
        };
        showInv();
    });

    // ── Z key handler (Pickup furniture) ──
    scene.onKeyboardObservable.add((info) => {
        if (info.type !== KeyboardEventTypes.KEYDOWN) return;
        if (info.event.key.toLowerCase() !== "z") return;
        if (state.shopOpen || state.isTalking || state.inventoryOpen) return;
        if (world.state.currentRoom !== "player_house") return;

        const picked = pickupNearbyFurniture(furnitureCtx, player);
        if (picked) {
            ui.showSpeech("", "家具を収納したよ！");
            state.isTalking = true;
        }
    });

    // ── S key handler (Save) ──
    scene.onKeyboardObservable.add((info) => {
        if (info.type !== KeyboardEventTypes.KEYDOWN) return;
        if (info.event.key !== "5") return;
        if (state.shopOpen || state.isTalking || state.inventoryOpen) return;

        saveGame(state, player, world, furnitureCtx);
        ui.showNotification("💾 セーブしました！");
    });

    return state;
}
