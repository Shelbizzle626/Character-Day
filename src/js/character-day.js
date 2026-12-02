import { loadHeaderFooter } from "./utils.mjs";
import { getDayList, removeRide, toggleDone, clearDay } from "./characterDay.mjs";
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
    <li class="day-ride${saved.done ? " is-done" : ""}">
      <input type="checkbox" class="done-check" id="done-${saved.id}"
        data-ride-id="${saved.id}" ${saved.done ? "checked" : ""}>
      <label for="done-${saved.id}" class="ride-name">${saved.name}</label>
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

function summaryText(saved) {
    const doneCount = saved.filter((ride) => ride.done).length;
    const rideWord = saved.length === 1 ? "ride" : "rides";
    return `${saved.length} ${rideWord} planned · ${doneCount} done`;
}

function render() {
    const saved = getDayList();

    if (saved.length === 0) {
        status.innerHTML = `Your Character Day is empty. <a href="index.html">Find a character</a> and add their rides.`;
        dayList.innerHTML = "";
        return;
    }

    status.textContent = summaryText(saved);

    if (parkHours.length === 0) {
        dayList.innerHTML = `
      <p>Live ride status is unavailable right now.</p>
      <ul class="ride-list">${saved.map(dayRideTemplate).join("")}</ul>`;
        `<button type="button" class="remove-btn clear-btn">Clear list</button>`;
        return;
    }

    dayList.innerHTML =
        parkHoursTemplate(parkHours) +
        parkGroupsTemplate(saved) +
        `<button type="button" class="remove-btn clear-btn">Clear list</button>`;
}

dayList.addEventListener("click", (event) => {
    if (event.target.closest(".clear-btn")) {
        if (confirm("Remove all rides from My Character Day?")) {
            clearDay();
            render();
        }
        return;
    }

    const button = event.target.closest(".remove-btn");
    if (!button) return;

    removeRide(button.dataset.rideId);
    render();
});

dayList.addEventListener("change", (event) => {
    const checkbox = event.target.closest(".done-check");
    if (!checkbox) return;

    const done = toggleDone(checkbox.dataset.rideId);
    checkbox.closest(".day-ride").classList.toggle("is-done", done);
    status.textContent = summaryText(getDayList());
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