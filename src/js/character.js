import { loadHeaderFooter, getParam, formatTime } from "./utils.mjs";
import { getCharacterById } from "./disneyApi.mjs";
import { getResortLive, getResortHoursToday, findRide } from "./themeParksApi.mjs";
import { isFavorite, toggleFavorite } from "./favorites.mjs";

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
         <h2>Park Attractions</h2>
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
            loadRideStatus(character.parkAttractions);
        }
    } catch (error) {
        console.error(error);
        container.innerHTML = `<p>Sorry, we couldn't find that character. <a href="index.html">Try another search</a>.</p>`;
    }
}

const STATUS_LABELS = {
    CLOSED: "Closed",
    DOWN: "Temporarily down",
    REFURBISHMENT: "Under refurbishment",
};

function rideStatusTemplate(ride) {
    if (ride.status === "OPERATING") {
        const wait = ride.queue?.STANDBY?.waitTime;
        const waitText = wait != null ? ` · ${wait} min wait` : "";
        return `<span class="ride-status open">Open${waitText}</span>`;
    }

    const label = STATUS_LABELS[ride.status] ?? ride.status;
    return `<span class="ride-status closed">${label}</span>`;
}

function parkHoursTemplate(parks) {
    const items = parks
        .map((park) => {
            const text = park.hours
                ? `${formatTime(park.hours.openingTime, park.timezone)} – ${formatTime(park.hours.closingTime, park.timezone)}`
                : "Closed today";
            return `<li><strong>${park.name}:</strong> ${text}</li>`;
        })
        .join("");

    return `
    <div class="park-hours">
      <h3>Today's Park Hours <small>(Pacific Time)</small></h3>
      <ul>${items}</ul>
    </div>`;
}

async function loadRideStatus(attractions) {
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
    ${rows
                .map((row) => `<li><span class="ride-name">${row.name}</span> ${rideStatusTemplate(row.ride)}</li>`)
                .join("")}
  </ul>`;
    } catch (error) {
        console.error(error);
        section.innerHTML = `
      <h2>Park Attractions</h2>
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