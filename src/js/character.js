import { loadHeaderFooter, getParam, loadingTemplate } from "./utils.mjs";
import { getCharacterById } from "./disneyApi.mjs";
import { getResortLive, getResortHoursToday, findRide } from "./themeParksApi.mjs";
import { isFavorite, toggleFavorite } from "./favorites.mjs";
import { isInDay, toggleRide } from "./characterDay.mjs";
import { rideStatusTemplate, parkHoursTemplate } from "./rideTemplates.mjs";

loadHeaderFooter();

const container = document.querySelector("#character-details");

function listSection(title, items) {
    if (!items || items.length === 0) return "";
    return `
    <details class="detail-list">
      <summary><span>${title}</span><span class="count">${items.length}</span></summary>
      <ul>${items.map((item) => `<li>${typeof item === "string" ? item : item.name ?? ""}</li>`).join("")}</ul>
    </details>`;
}

function characterTemplate(character) {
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

async function init() {
    const id = getParam("id");

    if (!id) {
        container.innerHTML = `<p>No character selected. <a href="index.html">Search for one</a>.</p>`;
        return;
    }

    try {
        const character = await getCharacterById(id);
        if (!character || !character.name) throw new Error("Character not found");

        document.title = `${character.name} | Character Day`;
        container.innerHTML = characterTemplate(character);
        setupFavoriteButton(character);

        if (character.parkAttractions?.length) {
            loadRideStatus(character);
        }
    } catch (error) {
        console.error(error);
        container.innerHTML = `<p>Sorry, we couldn't find that character. <a href="index.html">Try another search</a>.</p>`;
    }
}

function updateDayButton(button, added) {
    button.textContent = added ? "✓ In My Day" : "+ My Day";
    button.setAttribute("aria-pressed", added);
}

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

async function loadRideStatus(character) {
    const attractions = character.parkAttractions;
    const section = document.querySelector("#attractions");

    try {
        const [liveRides, parkHours] = await Promise.all([
            getResortLive(),
            getResortHoursToday(),
        ]);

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

        section.querySelector(".ride-list").addEventListener("click", (event) => {
            const button = event.target.closest(".day-btn");
            if (!button) return;

            const row = rows.find((r) => r.ride.id === button.dataset.rideId);
            const added = toggleRide(row.ride, character);
            updateDayButton(button, added);
            if (added) button.classList.add("pop");
            section.querySelector(".ride-list").addEventListener("animationend", (event) => {
                event.target.classList.remove("pop");
            });
        });
    } catch (error) {
        console.error(error);
        section.innerHTML = `
      <h2>Disneyland Attractions</h2>
      <p>Live ride status is unavailable right now.</p>
      <ul>${attractions.map((name) => `<li>${name}</li>`).join("")}</ul>`;
    }
}

function updateFavoriteButton(button, saved) {
    button.textContent = saved ? "★ Favorited" : "☆ Favorite";
    button.setAttribute("aria-pressed", saved);
}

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