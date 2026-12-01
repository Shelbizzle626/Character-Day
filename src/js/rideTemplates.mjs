import { formatTime } from "./utils.mjs";
import { DISNEYLAND_PARKS } from "./themeParksApi.mjs";

const SHORT_PARK_NAMES = {
    [DISNEYLAND_PARKS.disneyland]: "Disneyland",
    [DISNEYLAND_PARKS.californiaAdventure]: "California Adventure",
};

const STATUS_LABELS = {
    CLOSED: "Closed",
    DOWN: "Temporarily down",
    REFURBISHMENT: "Under refurbishment",
};

export function rideStatusTemplate(ride) {
    if (!ride) {
        return `<span class="ride-status unknown">Status unavailable</span>`;
    }

    if (ride.status === "OPERATING") {
        const wait = ride.queue?.STANDBY?.waitTime;
        const waitText = wait != null ? ` · ${wait} min wait` : "";
        return `<span class="ride-status open">Open${waitText}</span>`;
    }

    const label = STATUS_LABELS[ride.status] ?? ride.status;
    const style = ride.status === "DOWN" ? "down" : "closed";
    return `<span class="ride-status ${style}">${label}</span>`;
}

export function parkHoursTemplate(parks, headingLevel = 3) {
    const items = parks
        .map((park) => {
            const text = park.hours
                ? `${formatTime(park.hours.openingTime, park.timezone)} – ${formatTime(park.hours.closingTime, park.timezone)}`
                : "Closed today";
            return `<li><strong>${SHORT_PARK_NAMES[park.id] ?? park.name}:</strong> <span class="hours-time">${text}</span></li>`;
        })
        .join("");

    return `
    <div class="park-hours">
      <h${headingLevel}>Today's Park Hours <small>(Pacific Time)</small></h${headingLevel}>
      <ul>${items}</ul>
    </div>`;
}