/* Material 3 extras: filter chips, bottom navigation bar, and a ticket bar on event pages.
   Works alongside events.js; it does not change prices, tickets or payment. */
(() => {
    const on = (name, fn) => {            // run again whenever events.js redraws
        const old = window[name];
        if (typeof old === "function") window[name] = (...a) => { const r = old(...a); fn(); return r; };
    };
    const FILTERS = [["all", "All"], ["place", "In person"], ["online", "Online"], ["free", "Free"]];
    let filter = "all";

    const matches = e => filter === "all" || (filter === "online" && e.isOnline) || (filter === "place" && !e.isOnline)
        || (filter === "free" && getTickets(e).every(t => Number(t.price) === 0));

    function applyFilter() {
        const list = document.getElementById("upcoming-events-list");
        if (!list) return;
        const events = EVENTS.filter(e => !isPastEvent(e)).sort((a, b) => a.date.localeCompare(b.date));
        list.querySelectorAll(".event-card").forEach((card, i) => { 
            const show = matches(events[i]);
            card.classList.toggle("chip-in", show && card.hidden);   // only cards that just came back
            card.hidden = !show;
        });
        document.getElementById("chip-note").textContent = events.some(matches) ? "" : "No upcoming events of this kind yet.";
    }

    function chips() {
        const list = document.getElementById("upcoming-events-list");
        if (!list) return;
        list.insertAdjacentHTML("beforebegin", `<div class="chips" role="group" aria-label="Show">${FILTERS.map(([id, name]) =>
            `<button type="button" data-chip="${id}" aria-pressed="${id === filter}"><span>${name}</span></button>`).join("")}</div>
            <p id="chip-note" class="empty-note" aria-live="polite"></p>`);
        document.querySelector(".chips").addEventListener("click", e => {
            const b = e.target.closest("button");
            if (!b) return;
            filter = b.dataset.chip;
            document.querySelectorAll("[data-chip]").forEach(c => c.setAttribute("aria-pressed", c === b));
            applyFilter();
        });
        applyFilter();
    }

    function navBar() {
        if (document.getElementById("checkout-form")) return;   // nothing to distract from paying
        const cart = !!document.getElementById("cart-page");
        const item = (href, icon, text, current, badge = "") =>
            `<a href="${href}" ${current ? 'aria-current="page"' : ""}><i><span class="mi" style="--i:var(--i-${icon})"></span>${badge}</i>${text}</a>`;
        document.body.insertAdjacentHTML("beforeend", `<nav class="nav-bar" aria-label="Main">
            ${item("index.html", "event", "Events", !cart)}
            ${item("cart.html", "cart", "Cart", cart, '<b data-n="0">0</b>')}
            ${item("https://wa.me/" + WHATSAPP_NUMBER, "chat", "WhatsApp", false)}</nav>`);
        badge();
    }
    function badge() {
        const b = document.querySelector(".nav-bar b");
        if (!b) return;
        const n = getCart().reduce((s, i) => s + Number(i.quantity), 0);
        const grew = n > Number(b.dataset.n);
        b.textContent = b.dataset.n = n;
        if (grew) { b.classList.remove("pop"); void b.offsetWidth; b.classList.add("pop"); }
    }

    let watcher;
    function buyBar() {
        document.querySelector(".buy-bar")?.remove();
        watcher?.disconnect();
        const form = document.getElementById("ticket-form");
        if (!form) return;
        const event = getEventFromQuery(), price = lowestPrice(event);
        document.body.insertAdjacentHTML("beforeend", `<div class="buy-bar"><span><strong>${price > 0 ? "From " + formatPrice(price) : "Free"}</strong>
            <small>${escapeHtml(seatsInfo(event).text)}</small></span><button type="button" class="btn btn-primary">Choose ticket</button></div>`);
        const bar = document.querySelector(".buy-bar");
        bar.querySelector("button").addEventListener("click", () => form.scrollIntoView());
        watcher = new IntersectionObserver(([e]) => { bar.hidden = e.isIntersecting; }, { rootMargin: "0px 0px -45% 0px" });
        watcher.observe(form);
    }

    on("updateCartCount", badge);
    on("renderEventList", () => { if (document.querySelector(".chips")) applyFilter(); });
    on("renderEventDetail", buyBar);
    document.addEventListener("DOMContentLoaded", () => { navBar(); if (typeof EVENTS !== "undefined") { chips(); buyBar(); } });
})();
