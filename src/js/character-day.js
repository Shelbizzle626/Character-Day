/**
 * character-day.js
 * Script for the My Character Day page (character-day.html). Shows the
 * saved rides grouped by park with live status, a summary with the total
 * wait, and controls to mark rides done, reorder, remove, or clear them.
 */

import { loadHeaderFooter, loadingTemplate } from "./utils.mjs";
import { getDayList, removeRide, toggleDone, clearDay, moveRide } from "./characterDay.mjs";
import { getResortLive, getResortHoursToday } from "./themeParksApi.mjs";
import { rideStatusTemplate, parkHoursTemplate } from "./rideTemplates.mjs";

loadHeaderFooter();

const status = document.querySelector("#day-status");
const dayList = document.querySelector("#day-list");

// Live data is loaded once when the page opens and reused every time the
// list is redrawn, so removing or moving a ride doesn't call the API again.
let liveRides = [];
let parkHours = [];

const CLEAR_BUTTON = `<button type="button" class="remove-btn clear-btn">Clear list</button>`;

/* ===== Templates ===== */

/**
 * Builds one saved ride row: done checkbox, name, live status, the
 * character it came from, Remove, and up/down buttons.
 * The ride name is the checkbox's <label>, so tapping the name checks the box too.
 * .map() passes (item, index, array), so this gets its position in the park group.
 * @param {Object} saved - A saved ride from My Character Day
 * @param {number} index - The ride's position within its park group
 * @param {Array} group - All saved rides in the same park group
 * @returns {string} HTML for the row
 */
function dayRideTemplate(saved, index, group) {
    const live = liveRides.find((ride) => ride.id === saved.id);
    // The first ride can't move up and the last can't move down.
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

/**
 * Groups the saved rides under a heading for each park.
 * Parks with no saved rides are skipped, so there are no empty headings.
 * @param {Array} saved - All saved rides
 * @returns {string} HTML for the park groups
 */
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

/* ===== Summary ===== */

/**
 * Turns a number of minutes into readable text, like "45 min" or "1 hr 25 min".
 * @param {number} total - Minutes
 * @returns {string} The formatted time
 */
function formatMinutes(total) {
    if (total < 60) return `${total} min`;
    const hours = Math.floor(total / 60);
    const minutes = total % 60;
    return minutes ? `${hours} hr ${minutes} min` : `${hours} hr`;
}

/**
 * Adds up the current standby waits for the rides not yet marked done.
 * Closed or down rides, and shows with no standby line, count as 0.
 * @param {Array} saved - All saved rides
 * @returns {number} The total wait in minutes
 */
function totalWait(saved) {
    return saved
        .filter((ride) => !ride.done)
        // reduce() starts at 0 and adds each ride's wait to the running sum.
        .reduce((sum, ride) => {
            const live = liveRides.find((item) => item.id === ride.id);
            const wait = live?.status === "OPERATING" ? live.queue?.STANDBY?.waitTime ?? 0 : 0;
            return sum + wait;
        }, 0);
}

/**
 * Builds the summary line, e.g. "6 rides · 2 done · 1 hr 5 min total wait".
 * The total wait is left out if live data didn't load, so it never shows a
 * misleading "0 min".
 * @param {Array} saved - All saved rides
 * @returns {string} The summary text
 */
function summaryText(saved) {
    const doneCount = saved.filter((ride) => ride.done).length;
    const rideWord = saved.length === 1 ? "ride" : "rides";
    const parts = [`${saved.length} ${rideWord}`, `${doneCount} done`];

    if (liveRides.length > 0) {
        parts.push(`${formatMinutes(totalWait(saved))} total wait`);
    }

    return parts.join(" · ");
}

/* ===== Rendering ===== */

/**
 * Redraws the whole page from localStorage: the summary, park hours, ride
 * groups, and Clear button. Shows a helpful message if the list is empty,
 * and a plain list if live data couldn't be loaded.
 */
function render() {
    const saved = getDayList();

    if (saved.length === 0) {
        status.innerHTML = `Your Character Day is empty. <a href="index.html">Find a character</a> and add their rides.`;
        dayList.innerHTML = "";
        return;
    }

    status.textContent = summaryText(saved);

    // No park data means the API failed, so we can't group by park.
    if (parkHours.length === 0) {
        dayList.innerHTML = `
      <p>Live ride status is unavailable right now.</p>
      <ul class="ride-list">${saved.map(dayRideTemplate).join("")}</ul>
      ${CLEAR_BUTTON}`;
        return;
    }

    // Heading level 2, since the park hours come right after the page's h1.
    dayList.innerHTML =
        parkHoursTemplate(parkHours, 2) +
        parkGroupsTemplate(saved) +
        CLEAR_BUTTON;
}

/**
 * Puts keyboard focus back on a ride's move button after the list is redrawn.
 * render() rebuilds every button, which would otherwise drop focus. If the
 * same button is now disabled (the ride reached the top or bottom), focus
 * goes to the ride's other move button instead.
 * @param {string} rideId - The ride that was moved
 * @param {string} direction - "-1" (up) or "1" (down), as text from the data attribute
 */
function restoreMoveFocus(rideId, direction) {
    const buttons = [...dayList.querySelectorAll(`.move-btn[data-ride-id="${rideId}"]`)];
    const sameButton = buttons.find((b) => b.dataset.direction === direction && !b.disabled);
    (sameButton ?? buttons.find((b) => !b.disabled))?.focus();
}

/* ===== Event handlers ===== */

// One click listener handles every button in the list (event delegation).
// Each branch ends with return so only one action runs per click.
dayList.addEventListener("click", (event) => {
    // Move a ride up or down within its park.
    const moveButton = event.target.closest(".move-btn");
    if (moveButton) {
        const { rideId, direction } = moveButton.dataset;
        // Data attributes are text, so convert the direction for the math in moveRide.
        moveRide(rideId, Number(direction));
        render();
        restoreMoveFocus(rideId, direction);
        return;
    }

    // Clear the whole list. Checked before .remove-btn because the Clear
    // button also has that class for its styling. confirm() prevents an
    // accidental tap from wiping the list, since it can't be undone.
    if (event.target.closest(".clear-btn")) {
        if (confirm("Remove all rides from My Character Day?")) {
            clearDay();
            render();
        }
        return;
    }

    // Remove one ride.
    const button = event.target.closest(".remove-btn");
    if (!button) return;

    removeRide(button.dataset.rideId);
    render();
});

// Mark a ride done or not done. Instead of redrawing the whole list (which
// would lose keyboard focus), only that row's style and the summary are updated.
dayList.addEventListener("change", (event) => {
    const checkbox = event.target.closest(".done-check");
    if (!checkbox) return;

    const done = toggleDone(checkbox.dataset.rideId);
    checkbox.closest(".day-ride").classList.toggle("is-done", done);
    status.textContent = summaryText(getDayList());
});

/* ===== Page start-up ===== */

/**
 * Loads live ride data and park hours, then draws the page.
 * Skips the API calls entirely if no rides are saved.
 */
async function init() {
    if (getDayList().length === 0) {
        render();
        return;
    }

    status.innerHTML = loadingTemplate("Loading live ride status…");

    try {
        // Destructuring assignment fills the two variables declared at the top.
        [liveRides, parkHours] = await Promise.all([
            getResortLive(),
            getResortHoursToday(),
        ]);
    } catch (error) {
        // render() still shows the saved rides without live data.
        console.error(error);
    }

    render();
}

init();