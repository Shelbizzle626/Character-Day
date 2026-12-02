/**
 * rideTemplates.mjs
 * HTML templates for ride status badges and park hours. Shared by the
 * home page, the character page, and My Character Day so they all look
 * the same and only need to be changed in one place.
 */

import { formatTime } from "./utils.mjs";
import { DISNEYLAND_PARKS } from "./themeParksApi.mjs";

/**
 * Short park names for the park hours box, so each line fits on a phone.
 * The square brackets are computed property names: they use the park IDs
 * from themeParksApi.mjs as the keys.
 */
const SHORT_PARK_NAMES = {
    [DISNEYLAND_PARKS.disneyland]: "Disneyland",
    [DISNEYLAND_PARKS.californiaAdventure]: "California Adventure",
};

/** Friendly labels for the ThemeParks.wiki status codes (other than OPERATING). */
const STATUS_LABELS = {
    CLOSED: "Closed",
    DOWN: "Temporarily down",
    REFURBISHMENT: "Under refurbishment",
};

/**
 * Builds the colored status badge for a ride.
 * Open rides show their standby wait. "Down" (temporarily stopped) gets its
 * own amber style, separate from red "Closed," because a down ride may reopen soon.
 * @param {Object|null} ride - A live ride from ThemeParks.wiki, or null if no live data was found
 * @returns {string} HTML for the badge
 */
export function rideStatusTemplate(ride) {
    if (!ride) {
        return `<span class="ride-status unknown">Status unavailable</span>`;
    }

    if (ride.status === "OPERATING") {
        // Some rides and shows have no queue at all; optional chaining (?.) avoids an error.
        const wait = ride.queue?.STANDBY?.waitTime;
        // != null skips both null and undefined, but still shows a wait of 0.
        const waitText = wait != null ? ` · ${wait} min wait` : "";
        return `<span class="ride-status open">Open${waitText}</span>`;
    }

    // Fall back to the raw status code if the API ever sends one we haven't planned for.
    const label = STATUS_LABELS[ride.status] ?? ride.status;
    const style = ride.status === "DOWN" ? "down" : "closed";
    return `<span class="ride-status ${style}">${label}</span>`;
}

/**
 * Builds the "Today's Park Hours" box.
 * @param {Array} parks - Park hours from getResortHoursToday()
 * @param {number} [headingLevel=3] - Which heading tag to use (2 or 3), so the
 *   heading order stays correct on each page (no skipping from h1 to h3)
 * @returns {string} HTML for the park hours box
 */
export function parkHoursTemplate(parks, headingLevel = 3) {
    const items = parks
        .map((park) => {
            const text = park.hours
                ? `${formatTime(park.hours.openingTime, park.timezone)} – ${formatTime(park.hours.closingTime, park.timezone)}`
                : "Closed today";
            // The hours-time span keeps the time on one line if the row has to wrap.
            return `<li><strong>${SHORT_PARK_NAMES[park.id] ?? park.name}:</strong> <span class="hours-time">${text}</span></li>`;
        })
        .join("");

    return `
    <div class="park-hours">
      <h${headingLevel}>Today's Park Hours <small>(Pacific Time)</small></h${headingLevel}>
      <ul>${items}</ul>
    </div>`;
}