/**
 * character.js
 * Script for the character details page (character.html?id=...).
 * Shows the character's picture, films, TV shows, allies and enemies, a
 * favorite button, and their Disneyland rides with live status and
 * "+ My Day" buttons.
 */

import { loadHeaderFooter, getParam, loadingTemplate } from "./utils.mjs";
import { getCharacterById } from "./disneyApi.mjs";
import { getResortLive, getResortHoursToday, findRide } from "./themeParksApi.mjs";
import { isFavorite, toggleFavorite } from "./favorites.mjs";
import { isInDay, toggleRide } from "./characterDay.mjs";
import { rideStatusTemplate, parkHoursTemplate } from "./rideTemplates.mjs";

loadHeaderFooter();

const container = document.querySelector("#character-details");

/* ===== Templates ===== */

/**
 * Builds a collapsible list (like Films or TV Shows) using <details>, which
 * opens and closes without any JavaScript.
 * Returns an empty string for an empty list so no empty heading appears.
 * Each item can be a plain name or an object with a name, since the API
 * doesn't document which format allies and enemies use.
 * @param {string} title - The section title
 * @param {Array<string|Object>} items - The list items
 * @returns {string} HTML for the section, or "" if there are no items
 */
function listSection(title, items) {
    if (!items || items.length === 0) return "";
    return `
    <details class="detail-list">
      <summary><span>${title}</span><span class="count">${items.length}</span></summary>
      <ul>${items.map((item) => `<li>${typeof item === "string" ? item : item.name ?? ""}</li>`).join("")}</ul>
    </details>`;
}

/**
 * Builds the main layout for a character: picture, name with a favorite
 * button, collapsible lists, and a placeholder for the rides (filled in
 * later by loadRideStatus).
 * @param {Object} character - A character from the Disney API
 * @returns {string} HTML for the page content
 */
function characterTemplate(character) {
    // Skip the <img> if there's no picture, instead of showing a broken image.
    const image = character.imageUrl
        ? `<img src="${character.imageUrl}" alt="${character.name}" class="character-image">`
        : "";

    const attractions = character.parkAttractions?.length
        ? `<section class="attractions" id="attractions">
         <h2>Disneyland Attractions</h2>
         <p>${loadingTemplate("Loading ride status…")}</p>
       </section>`
        : "";

    return `
    <div class="character-layout">
      <div class="character-media">${image}</div>
      <div class="character-info">
        <div class="character-heading">
          <h1>${character.name}</h1>
          <button type="button" id="favorite-btn" class="favorite-btn" aria-pressed="false">☆ Favorite</button>
        </div>
        <div class="detail-lists">
          ${listSection("Films", character.films)}
          ${listSection("TV Shows", character.tvShows)}
          ${listSection("Allies", character.allies)}
          ${listSection("Enemies", character.enemies)}
        </div>
        ${attractions}
      </div>
    </div>`;
}

/**
 * Builds one ride row: name, live status badge, and "+ My Day" button.
 * @param {{name: string, ride: Object}} row - The Disney API attraction name and its matching live ride
 * @returns {string} HTML for the row
 */
function rideRowTemplate(row) {
    const added = isInDay(row.ride.id);
    return `
    <li class="ride-row">
      <span class="ride-name">${row.name}</span>
      ${rideStatusTemplate(row.ride)}
      <button type="button" class="day-btn" data-ride-id="${row.ride.id}" aria-pressed="${added}">
        ${added ? "✓ In My Day" : "+ My Day"}
      </button>
    </li>`;
}

/* ===== Page start-up ===== */

/**
 * Reads the character ID from the URL, loads the character, and shows the page.
 * Shows a friendly message if there's no ID or the character can't be found.
 */
async function init() {
    const id = getParam("id");

    if (!id) {
        container.innerHTML = `<p>No character selected. <a href="index.html">Search for one</a>.</p>`;
        return;
    }

    try {
        const character = await getCharacterById(id);
        // An unknown ID doesn't always return an error, so check for a name too.
        if (!character || !character.name) throw new Error("Character not found");

        document.title = `${character.name} | Character Day`;
        container.innerHTML = characterTemplate(character);
        // The button only exists after the template is on the page.
        setupFavoriteButton(character);

        // Show the character first, then load the rides separately so a slow
        // ride API doesn't hold up the whole page.
        if (character.parkAttractions?.length) {
            loadRideStatus(character);
        }
    } catch (error) {
        console.error(error);
        container.innerHTML = `<p>Sorry, we couldn't find that character. <a href="index.html">Try another search</a>.</p>`;
    }
}

/* ===== Disneyland rides ===== */

/**
 * Updates a "+ My Day" button to match whether its ride is saved.
 * @param {HTMLButtonElement} button - The ride's My Day button
 * @param {boolean} added - True if the ride is in My Character Day
 */
function updateDayButton(button, added) {
    button.textContent = added ? "✓ In My Day" : "+ My Day";
    button.setAttribute("aria-pressed", added);
}

/**
 * Loads live ride data and park hours, then shows the character's rides
 * that are at the Disneyland Resort. Rides at other parks are left out.
 * @param {Object} character - The character being shown
 */
async function loadRideStatus(character) {
    const attractions = character.parkAttractions;
    const section = document.querySelector("#attractions");

    try {
        // Load live rides and park hours at the same time.
        const [liveRides, parkHours] = await Promise.all([
            getResortLive(),
            getResortHoursToday(),
        ]);

        // Pair each attraction name with its live ride, then keep only the
        // ones found at Disneyland.
        const rows = attractions
            .map((name) => ({ name, ride: findRide(name, liveRides) }))
            .filter((row) => row.ride);

        if (rows.length === 0) {
            section.innerHTML = `
    <h2>Disneyland Attractions</h2>
    <p>None of this character's attractions are at the Disneyland Resort right now.</p>`;
            return;
        }

        section.innerHTML = `
  <h2>Disneyland Attractions</h2>
  ${parkHoursTemplate(parkHours)}
  <ul class="ride-list">
    ${rows.map(rideRowTemplate).join("")}
  </ul>`;

        const rideList = section.querySelector(".ride-list");

        // One listener handles every "+ My Day" button (event delegation).
        rideList.addEventListener("click", (event) => {
            const button = event.target.closest(".day-btn");
            if (!button) return;

            // toggleRide needs the full ride object, so look it up by the button's ID.
            const row = rows.find((r) => r.ride.id === button.dataset.rideId);
            const added = toggleRide(row.ride, character);
            updateDayButton(button, added);
            if (added) button.classList.add("pop");
        });

        // Remove the "pop" class when its animation ends so it can play again.
        rideList.addEventListener("animationend", (event) => {
            event.target.classList.remove("pop");
        });
    } catch (error) {
        // If live data fails, still list the attraction names.
        console.error(error);
        section.innerHTML = `
      <h2>Disneyland Attractions</h2>
      <p>Live ride status is unavailable right now.</p>
      <ul>${attractions.map((name) => `<li>${name}</li>`).join("")}</ul>`;
    }
}

/* ===== Favorite button ===== */

/**
 * Updates the favorite button to match whether the character is saved.
 * @param {HTMLButtonElement} button - The favorite button
 * @param {boolean} saved - True if the character is a favorite
 */
function updateFavoriteButton(button, saved) {
    button.textContent = saved ? "★ Favorited" : "☆ Favorite";
    button.setAttribute("aria-pressed", saved);
}

/**
 * Sets the favorite button's starting state and makes it toggle the
 * character in favorites. It only animates when turning a favorite on.
 * @param {Object} character - The character being shown
 */
function setupFavoriteButton(character) {
    const button = document.querySelector("#favorite-btn");
    updateFavoriteButton(button, isFavorite(character._id));

    button.addEventListener("click", () => {
        const saved = toggleFavorite(character);
        updateFavoriteButton(button, saved);
        if (saved) button.classList.add("pop");
    });

    button.addEventListener("animationend", () => button.classList.remove("pop"));
}

init();