/**
 * utils.mjs
 * Shared helper functions used by every page: loading the header and footer
 * partials, reading URL parameters, formatting times, working with
 * localStorage, and escaping user-typed text before it goes into the page.
 */

/**
 * Fetches an HTML partial (like the header or footer) as text.
 * import.meta.env.BASE_URL is "/Character-Day/" (set by `base` in vite.config.js),
 * so the same path works on the local dev server and on GitHub Pages.
 * @param {string} path - Path inside src/public, e.g. "partials/header.html"
 * @returns {Promise<string>} The partial's HTML
 */
export async function loadTemplate(path) {
    const response = await fetch(`${import.meta.env.BASE_URL}${path}`);
    if (!response.ok) throw new Error(`Couldn't load ${path}`);
    return response.text();
}

/**
 * Builds a loading message with an animated spinner in front of it.
 * The spinner is aria-hidden because the text already explains what's happening.
 * @param {string} message - Text to show, e.g. "Searching…"
 * @returns {string} HTML for the loading message
 */
export function loadingTemplate(message) {
    return `<span class="loading"><span class="spinner" aria-hidden="true"></span>${message}</span>`;
}

/**
 * Marks the nav link for the current page with aria-current="page".
 * Screen readers announce it as "current page," and the CSS uses the same
 * attribute to highlight the link.
 */
function markCurrentPage() {
    // The last part of the URL is the file name. On the home page the URL ends
    // in "/", so pop() returns "" and we fall back to "index.html".
    const page = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("#main-header nav a").forEach((link) => {
        if (link.getAttribute("href") === page) {
            link.setAttribute("aria-current", "page");
        }
    });
}

/**
 * Loads the shared header and footer partials into the page, fills in the
 * copyright year, and highlights the current page in the nav.
 */
export async function loadHeaderFooter() {
    // Fetch both partials at the same time instead of one after the other.
    const [header, footer] = await Promise.all([
        loadTemplate("partials/header.html"),
        loadTemplate("partials/footer.html"),
    ]);

    document.querySelector("#main-header").innerHTML = header;
    document.querySelector("#main-footer").innerHTML = footer;
    document.querySelector("#year").textContent = new Date().getFullYear();
    markCurrentPage();
}

/**
 * Reads one value from the URL's query string.
 * Example: on character.html?id=4703, getParam("id") returns "4703".
 * @param {string} name - The parameter name
 * @returns {string|null} The value as text, or null if it isn't in the URL
 */
export function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
}

/**
 * Formats an ISO date-time string as a short clock time, like "8 AM" or "10:30 PM".
 * @param {string} isoString - A time from the API, e.g. "2026-11-29T08:00:00-08:00"
 * @param {string} timeZone - The park's time zone, e.g. "America/Los_Angeles"
 * @returns {string} The formatted time
 */
export function formatTime(isoString, timeZone) {
    return new Date(isoString)
        .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone })
        // Drop ":00" from on-the-hour times so they fit on one line on phones.
        .replace(":00", "");
}

/**
 * Reads and parses a JSON value from localStorage.
 * @param {string} key - The localStorage key
 * @returns {*} The saved value, or null if it's missing or can't be parsed
 */
export function getLocalStorage(key) {
    // try/catch keeps one corrupted value from crashing the whole page.
    try {
        return JSON.parse(localStorage.getItem(key));
    } catch {
        return null;
    }
}

/**
 * Saves a value to localStorage as JSON (localStorage can only store text).
 * @param {string} key - The localStorage key
 * @param {*} data - Any value that can be turned into JSON
 */
export function setLocalStorage(key, data) {
    localStorage.setItem(key, JSON.stringify(data));
}

/**
 * Escapes the five characters that have special meaning in HTML, so
 * user-typed text (like a recent search) displays as plain text when it's
 * inserted with innerHTML instead of being read as markup.
 * @param {string} text - Text that may contain <, >, &, " or '
 * @returns {string} The same text, safe to place in HTML
 */
export function escapeHtml(text) {
    const map = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };
    return String(text).replace(/[&<>"']/g, (char) => map[char]);
}