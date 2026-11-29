export async function loadTemplate(path) {
    const response = await fetch(`${import.meta.env.BASE_URL}${path}`);
    if (!response.ok) throw new Error(`Couldn't load ${path}`);
    return response.text();
}

export async function loadHeaderFooter() {
    const [header, footer] = await Promise.all([
        loadTemplate("partials/header.html"),
        loadTemplate("partials/footer.html"),
    ]);

    document.querySelector("#main-header").innerHTML = header;
    document.querySelector("#main-footer").innerHTML = footer;
    document.querySelector("#year").textContent = new Date().getFullYear();
}

export function getParam(name) {
    return new URLSearchParams(window.location.search).get(name);
}

export function formatTime(isoString, timeZone) {
    return new Date(isoString).toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        timeZone,
    });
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