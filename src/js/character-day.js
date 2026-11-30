import { loadHeaderFooter } from "./utils.mjs";
import { getDayList, removeRide } from "./characterDay.mjs";
import { getResortLive, getResortHoursToday } from "./themeParksApi.mjs";
import { rideStatusTemplate, parkHoursTemplate } from "./rideTemplates.mjs";

loadHeaderFooter();

const status = document.querySelector("#day-status");
const dayList = document.querySelector("#day-list");

let liveRides = [];
let parkHours = [];

function dayRideTemplate(saved) {
    const live = liveRides.find((ride) => ride.id === saved.id);
    return `
    <li class="day-ride">
      <span class="ride-name">${saved.name}</span>
      ${rideStatusTemplate(live)}
      <a class="ride-character" href="character.html?id=${saved.characterId}">from ${saved.characterName}</a>
      <button type="button" class="remove-btn" data-ride-id="${saved.id}"
        aria-label="Remove ${saved.name} from My Character Day">Remove</button>
    </li>`;
}

function parkGroupsTemplate(saved) {
    return parkHours
        .map((park) => {
            const rides = saved.filter((ride) => ride.parkId === park.id);
            if (rides.length === 0) return "";
            return `
        <section class="park-group">
          <h2>${park.name}</h2>
          <ul class="ride-list">${rides.map(dayRideTemplate).join("")}</ul>
        </section>`;
        })
        .join("");
}

function render() {
    const saved = getDayList();

    if (saved.length === 0) {
        status.innerHTML = `Your Character Day is empty. <a href="index.html">Find a character</a> and add their rides.`;
        dayList.innerHTML = "";
        return;
    }

    status.textContent = `${saved.length} ride${saved.length === 1 ? "" : "s"} planned`;

    if (parkHours.length === 0) {
        dayList.innerHTML = `
      <p>Live ride status is unavailable right now.</p>
      <ul class="ride-list">${saved.map(dayRideTemplate).join("")}</ul>`;
        return;
    }

    dayList.innerHTML = parkHoursTemplate(parkHours) + parkGroupsTemplate(saved);
}

dayList.addEventListener("click", (event) => {
    const button = event.target.closest(".remove-btn");
    if (!button) return;

    removeRide(button.dataset.rideId);
    render();
});

async function init() {
    if (getDayList().length === 0) {
        render();
        return;
    }

    status.textContent = "Loading live ride status…";

    try {
        [liveRides, parkHours] = await Promise.all([
            getResortLive(),
            getResortHoursToday(),
        ]);
    } catch (error) {
        console.error(error);
    }

    render();
}

init();