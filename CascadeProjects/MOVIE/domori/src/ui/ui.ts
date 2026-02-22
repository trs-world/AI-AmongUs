import { FURNITURE_CATALOG } from "../game/furniture";

export interface UIContext {
    updateHUD(coins: number, items: number, loanLevel: number): void;
    showSpeech(name: string, text: string): void;
    hideSpeech(): void;
    showPrompt(text: string): void;
    hidePrompt(): void;
    showShop(
        coins: number,
        items: number,
        onSell: () => void,
        onBuy: (catalogIndex: number) => void
    ): void;
    hideShop(): void;
    showInventory(
        items: { kind: string; label: string }[],
        inPlayerHouse: boolean,
        onPlace: (index: number) => void,
        onClose: () => void
    ): void;
    hideInventory(): void;
    showNotification(text: string): void;
}

export function initUI(): UIContext {
    const coinEl = document.getElementById("coin-count")!;
    const itemEl = document.getElementById("item-count")!;
    const loanEl = document.getElementById("loan-display")!;
    const speechBubble = document.getElementById("speech-bubble")!;
    const speechName = document.getElementById("speech-name")!;
    const speechText = document.getElementById("speech-text")!;
    const promptEl = document.getElementById("interact-prompt")!;
    const shopUI = document.getElementById("shop-ui")!;
    const shopCloseBtn = document.getElementById("shop-close-btn")!;
    const sellAllBtn = document.getElementById("sell-all-btn")!;
    const furnitureList = document.getElementById("furniture-list")!;
    const inventoryUI = document.getElementById("inventory-ui")!;
    const inventoryList = document.getElementById("inventory-list")!;
    const invCloseBtn = document.getElementById("inv-close-btn")!;

    let currentSellCb: (() => void) | null = null;
    let currentBuyCb: ((idx: number) => void) | null = null;
    let shopCloseHandler: (() => void) | null = null;

    // Sell button
    sellAllBtn.addEventListener("click", () => {
        if (currentSellCb) currentSellCb();
    });

    // Close shop button
    shopCloseBtn.addEventListener("click", () => {
        shopUI.style.display = "none";
        if (shopCloseHandler) shopCloseHandler();
    });

    // Build furniture catalog UI
    function buildFurnitureListUI() {
        furnitureList.innerHTML = "";
        FURNITURE_CATALOG.forEach((cat, i) => {
            const div = document.createElement("div");
            div.className = "shop-item";

            const nameSpan = document.createElement("span");
            nameSpan.className = "item-name";
            nameSpan.textContent = cat.label;

            const priceSpan = document.createElement("span");
            priceSpan.className = "item-price";
            priceSpan.textContent = `${cat.price} 🪙`;

            const buyBtn = document.createElement("button");
            buyBtn.className = "buy-btn";
            buyBtn.textContent = "購入";
            buyBtn.addEventListener("click", () => {
                if (currentBuyCb) currentBuyCb(i);
            });

            div.appendChild(nameSpan);
            div.appendChild(priceSpan);
            div.appendChild(buyBtn);
            furnitureList.appendChild(div);
        });
    }

    buildFurnitureListUI();

    return {
        updateHUD(coins: number, items: number, loanLevel: number) {
            coinEl.textContent = String(coins);
            itemEl.textContent = String(items);
            if (loanLevel >= 3) {
                loanEl.textContent = "完済！";
            } else {
                const costs = [100, 200, 300];
                loanEl.textContent = `ローン: ${costs[loanLevel]}🪙`;
            }
        },

        showSpeech(name: string, text: string) {
            speechName.textContent = name;
            speechText.textContent = text;
            speechBubble.style.display = "block";
        },

        hideSpeech() {
            speechBubble.style.display = "none";
        },

        showPrompt(text: string) {
            promptEl.textContent = text;
            promptEl.style.display = "block";
        },

        hidePrompt() {
            promptEl.style.display = "none";
        },

        showShop(coins, items, onSell, onBuy) {
            currentSellCb = onSell;
            currentBuyCb = onBuy;
            shopCloseHandler = () => {
                currentSellCb = null;
                currentBuyCb = null;
            };
            shopUI.style.display = "block";
        },

        hideShop() {
            shopUI.style.display = "none";
            currentSellCb = null;
            currentBuyCb = null;
        },

        showInventory(items, inPlayerHouse, onPlace, onClose) {
            inventoryList.innerHTML = "";
            if (items.length === 0) {
                const empty = document.createElement("div");
                empty.className = "inv-empty";
                empty.textContent = "家具を持っていないよ";
                inventoryList.appendChild(empty);
            } else {
                items.forEach((item, i) => {
                    const div = document.createElement("div");
                    div.className = "inv-item";
                    const nameSpan = document.createElement("span");
                    nameSpan.className = "item-name";
                    nameSpan.textContent = item.label;
                    div.appendChild(nameSpan);
                    if (inPlayerHouse) {
                        const placeBtn = document.createElement("button");
                        placeBtn.className = "inv-place-btn";
                        placeBtn.textContent = "配置";
                        placeBtn.addEventListener("click", () => onPlace(i));
                        div.appendChild(placeBtn);
                    }
                    inventoryList.appendChild(div);
                });
            }
            invCloseBtn.onclick = () => {
                inventoryUI.style.display = "none";
                onClose();
            };
            inventoryUI.style.display = "block";
        },

        hideInventory() {
            inventoryUI.style.display = "none";
        },

        showNotification(text: string) {
            // Create toast notification element
            const toast = document.createElement("div");
            toast.textContent = text;
            toast.style.cssText = `
                position: fixed; top: 20px; right: 20px;
                background: rgba(0,0,0,0.78); color: #fff;
                padding: 12px 24px; border-radius: 12px;
                font-size: 15px; font-weight: 600;
                z-index: 100; pointer-events: none;
                animation: toast-fade 2s ease forwards;
            `;
            document.body.appendChild(toast);
            setTimeout(() => { toast.remove(); }, 2200);
        },
    };
}
