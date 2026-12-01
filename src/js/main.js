import { loadHeaderFooter, getParam, loadingTemplate } from "./utils.mjs";
import { searchCharacters } from "./disneyApi.mjs";

loadHeaderFooter();

const form = document.querySelector("#search-form");
const input = document.querySelector("#search-input");
const status = document.querySelector("#search-status");
const results = document.querySelector("#results");

function resultCardTemplate(character, index) {
    const image = character.imageUrl
        ? `<img src="${character.imageUrl}" alt="${character.name}" loading="lazy">`
        : "";

    return `
    <li class="result-card" style="--i: ${index}">
      <a href="character.html?id=${character._id}">
        ${image}
        <span>${character.name}</span>
      </a>
    </li>`;
}

async function runSearch(name) {
    status.innerHTML = loadingTemplate("Searching…");
    results.innerHTML = "";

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

form.addEventListener("submit", handleSearch);

const initialQuery = getParam("q");
if (initialQuery) {
    input.value = initialQuery;
    runSearch(initialQuery);
}