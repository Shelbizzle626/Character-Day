/**
 * main.js
 * Script for the home page (index.html): character search, result cards
 * with favorite buttons, recent search chips, and today's park hours banner.
 */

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

// Shown as "Try:" chips when the user has no recent searches yet.
const SUGGESTIONS = ["Mickey Mouse", "Ariel", "Stitch"];

// The characters from the latest search. The card favorite buttons need the
// full character object (name and image), not just the ID on the button.
let currentResults = [];

/* ===== Recent search chips ===== */

/**
 * Builds one chip button for a search term.
 * The term is escaped because it's text the user typed.
 * @param {string} term - A search term
 * @returns {string} HTML for the chip
 */
function chipTemplate(term) {
    const safe = escapeHtml(term);
    return `<li><button type="button" class="chip" data-term="${safe}">${safe}</button></li>`;
}

/**
 * Shows the recent search chips, or suggestion chips if there are none yet.
 * The Clear button only appears for real recent searches.
 */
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

// One listener handles every chip and the Clear button (event delegation).
recentBox.addEventListener("click", (event) => {
    const chip = event.target.closest(".chip");
    if (chip) {
        // Fill in the search box, then submit the form just like clicking
        // Search, so the chip reuses handleSearch (URL update + search).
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

/* ===== Search results ===== */

/**
 * Builds one character card for the search results.
 * The favorite button sits outside the link because HTML doesn't allow a
 * button inside a link.
 * @param {Object} character - A character from the Disney API
 * @param {number} index - The card's position, used by CSS (--i) to stagger the fade-in animation
 * @returns {string} HTML for the card
 */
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

/**
 * Searches the Disney API and shows the results as cards.
 * Only searches that find characters are saved to recent searches.
 * @param {string} name - The character name to search for
 */
async function runSearch(name) {
    status.innerHTML = loadingTemplate("Searching…");
    results.innerHTML = "";

    try {
        const characters = await searchCharacters(name);
        currentResults = characters;

        if (characters.length === 0) {
            status.textContent = `No characters found for "${name}". Try a character's name, like "Ariel." Pixar characters (like Nemo or Buzz Lightyear) aren't in the Disney API yet.`;
            return;
        }

        status.textContent = `${characters.length} result${characters.length === 1 ? "" : "s"} for "${name}"`;
        results.innerHTML = characters.map(resultCardTemplate).join("");

        addRecentSearch(name);
        renderRecentSearches();
    } catch (error) {
        console.error(error);
        status.textContent = "Something went wrong. Please try again.";
    }
}

/**
 * Handles the search form: puts the search term in the URL (?q=) and runs the search.
 * Keeping the term in the URL means Back, refresh, and shared links all
 * show the same results.
 * @param {SubmitEvent} event - The form's submit event
 */
function handleSearch(event) {
    // Stop the form from reloading the page.
    event.preventDefault();

    const name = input.value.trim();
    if (!name) return;

    // replaceState changes the URL without reloading the page or adding a new
    // history entry, so Back doesn't step through every search.
    const url = new URL(window.location);
    url.searchParams.set("q", name);
    history.replaceState(null, "", url);

    runSearch(name);
}

form.addEventListener("submit", handleSearch);

/* ===== Favorite buttons on cards ===== */

/**
 * Updates a card's star button to match whether the character is a favorite.
 * @param {HTMLButtonElement} button - The card's favorite button
 * @param {boolean} saved - True if the character is a favorite
 */
function updateCardFavButton(button, saved) {
    button.textContent = saved ? "★" : "☆";
    button.setAttribute("aria-pressed", saved);
}

// One listener handles the favorite button on every card.
results.addEventListener("click", (event) => {
    const button = event.target.closest(".card-fav-btn");
    if (!button) return;

    // data-id is text, but the API's _id is a number.
    const character = currentResults.find((c) => c._id === Number(button.dataset.id));
    const saved = toggleFavorite(character);
    updateCardFavButton(button, saved);
    if (saved) button.classList.add("pop");
});

// Remove the "pop" class when its animation ends, so it can play again next time.
results.addEventListener("animationend", (event) => {
    event.target.classList.remove("pop");
});

// When Back restores this page from the browser's back/forward cache, our
// JavaScript doesn't rerun, so the stars could be out of date (for example,
// after un-favoriting on the character page). event.persisted is true only
// in that case, so recheck every star against localStorage.
window.addEventListener("pageshow", (event) => {
    if (!event.persisted) return;
    results.querySelectorAll(".card-fav-btn").forEach((button) => {
        updateCardFavButton(button, isFavorite(button.dataset.id));
    });
});

/* ===== Park hours banner ===== */

/**
 * Shows today's park hours below the search box.
 * The hours are a bonus on this page, so if they fail to load the banner
 * is quietly removed instead of showing an error.
 */
async function loadParkHours() {
    const banner = document.querySelector("#park-hours-banner");

    try {
        const parks = await getResortHoursToday();
        // Heading level 2, since this comes right after the page's h1.
        banner.innerHTML = parkHoursTemplate(parks, 2);
    } catch (error) {
        console.error(error);
        banner.remove();
    }
}

loadParkHours();

/* ===== Start-up ===== */

// If the page was opened with ?q= (from Back, a refresh, or a shared link),
// fill in the search box and run that search right away.
const initialQuery = getParam("q");
if (initialQuery) {
    input.value = initialQuery;
    runSearch(initialQuery);
}