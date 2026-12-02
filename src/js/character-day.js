import { loadHeaderFooter } from "./utils.mjs";
import { getDayList, removeRide, toggleDone, clearDay, moveRide } from "./characterDay.mjs";
import { getResortLive, getResortHoursToday } from "./themeParksApi.mjs";
import { rideStatusTemplate, parkHoursTemplate } from "./rideTemplates.mjs";

loadHeaderFooter();

const status = document.querySelector("#day-status");
const dayList = document.querySelector("#day-list");

let liveRides = [];
let parkHours = [];

function dayRideTemplate(saved, index, group) {
    const live = liveRides.find((ride) => ride.id === saved.id);
    const isFirst = index === 0;
    const isLast = index === group.length - 1;

    return `
    <li class="day-ride${saved.done ? " is-done" : ""}">
      <input type="checkbox" class="done-check" id="done-${saved.id}"
        data-ride-id="${saved.id}" ${saved.done ? "checked" : ""}>
      <label for="done-${saved.id}" class="ride-name">${saved.name}</label>
      ${rideStatusTemplate(live)}
      <a class="ride-character" href="character.html?id=${saved.characterId}">from ${saved.characterName}</a>
      <button type="button" class="remove-btn" data-ride-id="${saved.id}"
        aria-label="Remove ${saved.name} from My Character Day">Remove</button>
      <div class="move-btns">
        <button type="button" class="move-btn" data-ride-id="${saved.id}" data-direction="-1"
          aria-label="Move ${saved.name} up" ${isFirst ? "disabled" : ""}>▲</button>
        <button type="button" class="move-btn" data-ride-id="${saved.id}" data-direction="1"
          aria-label="Move ${saved.name} down" ${isLast ? "disabled" : ""}>▼</button>
      </div>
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

function formatMinutes(total) {
    if (total < 60) return `${total} min`;
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`;
}

function totalWait(saved) {
    return saved
        .filter((ride) => !ride.done)
        .reduce((sum, ride) => {
            const live = liveRides.find((item) => item.id === ride.id);
            const wait = live?.status === "OPERATING" ? live.queue?.STANDBY?.waitTime ?? 0 : 0;
            return sum + wait;
        }, 0);
}

function summaryText(saved) {
    const doneCount = saved.filter((ride) => ride.done).length;
    const rideWord = saved.length === 1 ? "ride" : "rides";
    const parts = [`${saved.length} ${rideWord}`, `${doneCount} done`];

    if (liveRides.length > 0) {
        parts.push(`${formatMinutes(totalWait(saved))} total wait`);
    }

    return parts.join(" · ");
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

function restoreMoveFocus(rideId, direction) {
    const buttons = [...dayList.querySelectorAll(`.move-btn[data-ride-id="${rideId}"]`)];
    const sameButton = buttons.find((b) => b.dataset.direction === direction && !b.disabled);
    (sameButton ?? buttons.find((b) => !b.disabled))?.focus();
}

dayList.addEventListener("click", (event) => {
    const moveButton = event.target.closest(".move-btn");
    if (moveButton) {
        const { rideId, direction } = moveButton.dataset;
        moveRide(rideId, Number(direction));
        render();
        restoreMoveFocus(rideId, direction);
        return;
    }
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