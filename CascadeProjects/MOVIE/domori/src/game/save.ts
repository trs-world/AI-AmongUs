import type { Player } from "./player";
import type { World } from "./createScene";
import type { FurnitureContext } from "./furniture";

/* ── Serializable shapes ── */
export interface SaveData {
    version: 2;
    coins: number;
    inventoryCount: number;
    rareCount: number;
    loanLevel: number;
    playerX: number;
    playerZ: number;
    playerFacing: number;
    /** null = outdoors, string = interior label */
    currentRoom: string | null;
    /** true/false per WorldItem index */
    itemsCollected: boolean[];
    /** furniture sitting in the player's bag */
    furnitureInventory: { kind: string; label: string }[];
    /** furniture already placed in rooms */
    placedFurniture: {
        kind: string;
        label: string;
        x: number;
        y: number;
        z: number;
        inHouse: string;
    }[];
}

const STORAGE_KEY = "domori_save";

/* ── Public API ── */

export interface GameStateRef {
    coins: number;
    inventoryCount: number;
    rareCount: number;
    loanLevel: number;
}

export function saveGame(
    state: GameStateRef,
    player: Player,
    world: World,
    furnitureCtx: FurnitureContext,
): void {
    const data: SaveData = {
        version: 2,
        coins: state.coins,
        inventoryCount: state.inventoryCount,
        rareCount: state.rareCount,
        loanLevel: state.loanLevel,
        playerX: player.position.x,
        playerZ: player.position.z,
        playerFacing: player.facing,
        currentRoom: world.state.currentRoom,
        itemsCollected: world.items.map(it => it.collected),
        furnitureInventory: furnitureCtx.inventory.map(e => ({
            kind: e.kind,
            label: e.label,
        })),
        placedFurniture: furnitureCtx.items.map(f => ({
            kind: f.kind,
            label: f.label,
            x: f.mesh.position.x,
            y: f.mesh.position.y,
            z: f.mesh.position.z,
            inHouse: f.inHouse,
        })),
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
}

export function loadGame(): SaveData | null {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    try {
        const data = JSON.parse(raw) as SaveData;
        if (data.version !== 2) return null;
        return data;
    } catch {
        return null;
    }
}

export function hasSaveData(): boolean {
    return localStorage.getItem(STORAGE_KEY) !== null;
}
