/* =========================================================
   PRIORITYFIXA COMMERCE — STOREFRONT
========================================================= */

function renderProductGrid(targetId = "product-grid", limit = null) {

    const container = document.getElementById(targetId);

    if (!container || typeof PRODUCTS === "undefined") {
        return;
    }

    const products = limit ? PRODUCTS.slice(0, limit) : PRODUCTS;

    // The Add button turns into - 1 + once the item is in the cart (see syncProductButtons).
    container.innerHTML = products.map(product => `

        <article class="product-card">

            <img
                src="${product.image}"
                alt="${product.name}"
                class="product-image"
                loading="lazy"
                ${product.imagePosition ? `style="object-position: ${product.imagePosition}"` : ""}
            >

            <div class="product-body">

                <h3>${product.name}</h3>

                <p class="product-description">
                    ${product.description}
                </p>

                <span class="product-price">
                    ${formatPrice(product.price)}
                </span>

                <div class="product-action" data-product="${product.id}">

                    <button class="btn add-to-cart" data-step="1" data-role="add" aria-label="Add ${product.name}">
                        <span aria-hidden="true">+</span> Add
                    </button>

                    <div class="stepper" data-role="stepper" role="group" aria-label="${product.name} in your cart" hidden>
                        <button data-step="-1" aria-label="One less ${product.name}">&minus;</button>
                        <span data-role="count"></span>
                        <button data-step="1" data-role="more" aria-label="One more ${product.name}">+</button>
                    </div>

                </div>

            </div>

        </article>

    `).join("");

    container.querySelectorAll("[data-step]").forEach(button => {

        button.addEventListener("click", () => {

            const id = button.closest("[data-product]").dataset.product;
            const product = PRODUCTS.find(p => p.id === id);

            if (!product) {
                return;
            }

            const line = getCart().find(item => item.id === id);

            if (Number(button.dataset.step) > 0) {
                addToCart(product, 1);
            } else if (line) {
                updateItemQuantity(id, line.quantity - 1);
            }
        });
    });

    syncProductButtons();
}


/* =========================
   ADD BUTTON / STEPPER
   Shows how many of each item are in the cart. js/stall.js calls
   this after every cart change, so both places always agree.
========================= */

function syncProductButtons() {

    const cart = getCart();

    document.querySelectorAll("[data-product]").forEach(action => {

        const line = cart.find(item => item.id === action.dataset.product);
        const quantity = line ? Number(line.quantity) : 0;

        const add = action.querySelector('[data-role="add"]');
        const stepper = action.querySelector('[data-role="stepper"]');

        // Keep keyboard focus on the card when the button being used is swapped out.
        const hadFocus = action.contains(document.activeElement);
        const swapping = add.hidden !== (quantity > 0);

        add.hidden = quantity > 0;
        stepper.hidden = quantity === 0;
        action.querySelector('[data-role="count"]').textContent = quantity || "";

        if (hadFocus && swapping) {
            (quantity > 0 ? action.querySelector('[data-role="more"]') : add).focus({ preventScroll: true });
        }
    });
}


/* =========================
   INITIALIZE
========================= */

function renderStorefront() {

    if (document.getElementById("product-grid")) {
        renderProductGrid("product-grid");
    }

    if (document.getElementById("featured-product-grid")) {
        renderProductGrid("featured-product-grid", 3);
    }
}

document.addEventListener("DOMContentLoaded", renderStorefront);
