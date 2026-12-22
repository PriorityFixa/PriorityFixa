/* =========================================================
   STALL PAGE
   Keeps the order section in step with the cart: the payment
   form only shows when there is something in the cart.
========================================================= */

(function () {

    const baseUpdateCartCount = window.updateCartCount;

    function syncOrderSection() {

        const empty = getCart().length === 0;

        const form = document.getElementById("checkout-form");
        const heading = document.getElementById("checkout-heading");

        if (heading) {
            heading.hidden = empty;
        }

        if (!form) {
            return;
        }

        form.hidden = empty;

        if (empty) {
            return;
        }

        // A new order after a confirmed payment: reset the finished state.
        const button = form.querySelector('button[type="submit"]');

        if (button && button.disabled && /Confirmed/.test(button.textContent)) {

            button.disabled = false;
            button.textContent = "Continue to payment";

            const status = document.getElementById("payment-status");

            if (status) {
                status.remove();
            }
        }
    }

    // Every cart change goes through updateCartCount, so refresh here.
    window.updateCartCount = function () {

        baseUpdateCartCount();

        renderCartPage("cart-page");

        syncProductButtons();

        syncOrderSection();
    };

    document.addEventListener("DOMContentLoaded", syncOrderSection);

})();


/* =========================================================
   PICKUP OR DELIVERY
   The same small choice sits above the products and in the order
   form. Changing one changes the other, and it is remembered on
   this device. checkout.js sends it with the order.
========================================================= */

const RECEIVE_STORAGE_KEY = "priorityfixa_receive_stall";

let receiveChoice = "pickup";

function getReceiveChoice() {
    return receiveChoice;
}

(function () {

    const FIELD = {
        pickup: {
            label: "Pickup time (optional)",
            placeholder: "For example: today at 5pm"
        },
        delivery: {
            label: "Delivery address",
            placeholder: "Estate, street, building and house number"
        }
    };

    // What was typed for each choice, so a pickup time never ends up as an address.
    const typed = { pickup: "", delivery: "" };

    function show(choice) {

        const field = document.getElementById("customer-location");
        const label = document.getElementById("customer-location-label");
        const notes = BUSINESS_CONFIG.receiveNotes || {};

        document.querySelectorAll("[data-receive] input").forEach(input => {
            input.checked = input.value === choice;
        });

        document.querySelectorAll("[data-receive-note]").forEach(note => {
            note.textContent = notes[choice] || "";
        });

        if (field && choice !== receiveChoice) {
            typed[receiveChoice] = field.value;
            field.value = typed[choice];
        }

        if (field) {
            field.required = choice === "delivery";
            field.placeholder = FIELD[choice].placeholder;
        }

        if (label) {
            label.textContent = FIELD[choice].label;
        }

        receiveChoice = choice;
    }

    document.addEventListener("DOMContentLoaded", () => {

        let saved = null;

        try {
            saved = localStorage.getItem(RECEIVE_STORAGE_KEY);
        } catch (error) {
            console.warn("Could not read the pickup or delivery choice:", error);
        }

        show(saved === "delivery" ? "delivery" : "pickup");

        document.querySelectorAll("[data-receive] input").forEach(input => {

            input.addEventListener("change", () => {

                show(input.value);

                try {
                    localStorage.setItem(RECEIVE_STORAGE_KEY, input.value);
                } catch (error) {
                    console.warn("Could not save the pickup or delivery choice:", error);
                }
            });
        });
    });

})();
