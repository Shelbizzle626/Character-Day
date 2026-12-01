import { loadHeaderFooter, getParam, loadingTemplate } from "./utils.mjs";
import { searchCharacters } from "./disneyApi.mjs";
import { isFavorite, toggleFavorite } from "./favorites.mjs";
import { getResortHoursToday } from "./themeParksApi.mjs";
import { parkHoursTemplate } from "./rideTemplates.mjs";

loadHeaderFooter();

const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const status = document.querySelector("#search-status");
const results = document.querySelector("#results");

let currentResults = [];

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