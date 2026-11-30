import { loadHeaderFooter, getParam, } from "./utils.mjs";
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
    <section class="detail-list">
      <h2>${title}</h2>
      <ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>
    </section>`;
}

function characterTemplate(character) {
    const image = character.imageUrl
        ? `<img src="${character.imageUrl}" alt="${character.name}" class="character-image">`
        : "";

    const attractions = character.parkAttractions?.length
        ? `<section class="detail-list" id="attractions">
         <h2>Disneyland Attractions</h2>
         <p>Loading ride status…</p>
       </section>`
        : "";

    return `
    <h1>${character.name}</h1>
<button type="button" id="favorite-btn" class="favorite-btn" aria-pressed="false">☆ Add to Favorites</button>
    ${image}
    ${listSection("Films", character.films)}
    ${listSection("TV Shows", character.tvShows)}
    ${attractions}
  `;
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
    button.textContent = added ? "✓ In My Day" : "+ Add to My Day";
    button.setAttribute("aria-pressed", added);
}

function rideRowTemplate(row) {
    const added = isInDay(row.ride.id);
    return `
    <li>
      <span class="ride-name">${row.name}</span>
      ${rideStatusTemplate(row.ride)}
      <button type="button" class="day-btn" data-ride-id="${row.ride.id}" aria-pressed="${added}">
        ${added ? "✓ In My Day" : "+ Add to My Day"}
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
    button.textContent = saved ? "★ Favorited" : "☆ Add to Favorites";
    button.setAttribute("aria-pressed", saved);
}

function setupFavoriteButton(character) {
    const button = document.querySelector("#favorite-btn");
    updateFavoriteButton(button, isFavorite(character._id));

    button.addEventListener("click", () => {
        const saved = toggleFavorite(character);
        updateFavoriteButton(button, saved);
    });
}

init();