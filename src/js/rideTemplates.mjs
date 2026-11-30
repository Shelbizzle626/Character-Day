import { formatTime } from "./utils.mjs";

const STATUS_LABELS = {
    CLOSED: "Closed",
    DOWN: "Temporarily down",
    REFURBISHMENT: "Under refurbishment",
};

export function rideStatusTemplate(ride) {
    if (!ride) {
        return `<span class="ride-status closed">Status unavailable</span>`;
    }

    if (ride.status === "OPERATING") {
        const wait = ride.queue?.STANDBY?.waitTime;
        const waitText = wait != null ? ` · ${wait} min wait` : "";
        return `<span class="ride-status open">Open${waitText}</span>`;
    }

    const label = STATUS_LABELS[ride.status] ?? ride.status;
    return `<span class="ride-status closed">${label}</span>`;
}

export function parkHoursTemplate(parks) {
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