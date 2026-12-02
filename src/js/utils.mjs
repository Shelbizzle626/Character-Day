export async function loadTemplate(path) {
    const response = await fetch(`${import.meta.env.BASE_URL}${path}`);
    if (!response.ok) throw new Error(`Couldn't load ${path}`);
    return response.text();
}

export function loadingTemplate(message) {
    return `<span class="loading"><span class="spinner" aria-hidden="true"></span>${message}</span>`;
}

function markCurrentPage() {
    const page = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("#main-header nav a").forEach((link) => {
        if (link.getAttribute("href") === page) {
            link.setAttribute("aria-current", "page");
        }
    });
}

export async function loadHeaderFooter() {
    const [header, footer] = await Promise.all([
        loadTemplate("partials/header.html"),
        loadTemplate("partials/footer.html"),
    ]);

    document.querySelector("#main-header").innerHTML = header;
    document.querySelector("#main-footer").innerHTML = footer;
    document.querySelector("#year").textContent = new Date().getFullYear();
    markCurrentPage();
}


export function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
}

export function formatTime(isoString, timeZone) {
    return new Date(isoString)
        .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone })
        .replace(":00", "");
}

export function getLocalStorage(key) {
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

export function setLocalStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

export function escapeHtml(text) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(text).replace(/[&<>"']/g, (char) => map[char]);
}