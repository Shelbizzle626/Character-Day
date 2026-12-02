import { loadHeaderFooter, getParam, loadingTemplate, escapeHtml } from "./utils.mjs";
import { searchCharacters } from "./disneyApi.mjs";
import { isFavorite, toggleFavorite } from "./favorites.mjs";
import { getResortHoursToday } from "./themeParksApi.mjs";
import { parkHoursTemplate } from "./rideTemplates.mjs";
import { getRecentSearches, addRecentSearch, clearRecentSearches } from "./recentSearches.mjs";

loadHeaderFooter();

const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const status = document.querySelector("#search-status");
const results = document.querySelector("#results");
const recentBox = document.querySelector("#recent-searches");
const SUGGESTIONS = ["Mickey Mouse", "Ariel", "Stitch"];

let currentResults = [];

function chipTemplate(term) {
    const safe = escapeHtml(term);
    return `<li><button type="button" class="chip" data-term="${safe}">${safe}</button></li>`;
}

function renderRecentSearches() {
    const recent = getRecentSearches();
    const hasRecent = recent.length > 0;
    const terms = hasRecent ? recent : SUGGESTIONS;

    recentBox.innerHTML = `
    <span class="recent-label" id="recent-label">${hasRecent ? "Recent:" : "Try:"}</span>
    <ul class="chip-list" aria-labelledby="recent-label">
      ${terms.map(chipTemplate).join("")}
    </ul>
    ${hasRecent ? `<button type="button" class="chip-clear">Clear</button>` : ""}`;
}

recentBox.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (chip) {
        input.value = chip.dataset.term;
        form.requestSubmit();
        return;
    }

    if (event.target.closest(".chip-clear")) {
        clearRecentSearches();
        renderRecentSearches();
    }
});

renderRecentSearches();

function resultCardTemplate(character, index) {
    const image = character.imageUrl
        ? `<img src="${character.imageUrl}" alt="${character.name}" loading="lazy">`
        : "";
    const saved = isFavorite(character._id);

    return `
    <li class="result-card" style="--i: ${index}">
      <a href="character.html?id=${character._id}">
        ${image}
        <span>${character.name}</span>
      </a>
      <button type="button" class="card-fav-btn" data-id="${character._id}"
        aria-pressed="${saved}" aria-label="Favorite ${character.name}">${saved ? "★" : "☆"}</button>
    </li>`;
}

async function runSearch(name) {
    status.innerHTML = loadingTemplate("Searching…");
    results.innerHTML = "";
    addRecentSearch(name);
    renderRecentSearches();
    const characters = await searchCharacters(name);
    currentResults = characters;

    try {
        const characters = await searchCharacters(name);

        if (characters.length === 0) {
            status.textContent = `No characters found for "${name}".`;
            return;
        }

        status.textContent = `${characters.length} result${characters.length === 1 ? "" : "s"} for "${name}"`;
        results.innerHTML = characters.map(resultCardTemplate).join("");
    } catch (error) {
        console.error(error);
        status.textContent = "Something went wrong. Please try again.";
    }
}

function handleSearch(event) {
    event.preventDefault();

    const name = input.value.trim();
    if (!name) return;

    const url = new URL(window.location);
    url.searchParams.set("q", name);
    history.replaceState(null, "", url);

    runSearch(name);
}

function updateCardFavButton(button, saved) {
    button.textContent = saved ? "★" : "☆";
    button.setAttribute("aria-pressed", saved);
}

results.addEventListener("click", (event) => {
    const button = event.target.closest(".card-fav-btn");
    if (!button) return;

    const character = currentResults.find((c) => c._id === Number(button.dataset.id));
    const saved = toggleFavorite(character);
    updateCardFavButton(button, saved);
    if (saved) button.classList.add("pop");
});

results.addEventListener("animationend", (event) => {
    event.target.classList.remove("pop");
});

window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    results.querySelectorAll(".card-fav-btn").forEach((button) => {
        updateCardFavButton(button, isFavorite(button.dataset.id));
    });
});

form.addEventListener("submit", handleSearch);

async function loadParkHours() {
    const banner = document.querySelector("#park-hours-banner");

    try {
        const parks = await getResortHoursToday();
        banner.innerHTML = parkHoursTemplate(parks, 2);
    } catch (error) {
        console.error(error);
        banner.remove();
    }
}

loadParkHours();

const initialQuery = getParam("q");
if (initialQuery) {
    input.value = initialQuery;
    runSearch(initialQuery);
}