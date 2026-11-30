const THEMEPARKS_API = "https://api.themeparks.wiki/v1";

export const DISNEYLAND_PARKS = {
    disneyland: "7340550b-c14d-4def-80bb-acdb51d49a66",
    californiaAdventure: "832fcd51-ea19-4e77-85c7-75d5843b127c",
};

async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`ThemeParks API error: ${response.status}`);
    return response.json();
}

export async function getParkLive(parkId) {
    const json = await getJson(`${THEMEPARKS_API}/entity/${parkId}/live`);
    return json.liveData.filter(
        (item) => item.entityType === "ATTRACTION" || item.entityType === "SHOW"
    );
}

export async function getResortLive() {
    const parks = await Promise.all(
        Object.values(DISNEYLAND_PARKS).map((id) => getParkLive(id))
    );
    return parks.flat();
}

function todayInPark(timeZone) {
    return new Date().toLocaleDateString("en-CA", { timeZone });
}

export async function getParkHoursToday(parkId) {
    const json = await getJson(`${THEMEPARKS_API}/entity/${parkId}/schedule`);
    const today = todayInPark(json.timezone);
    const hours = json.schedule.find(
        (day) => day.date === today && day.type === "OPERATING"
    );
    return { id: parkId, name: json.name, timezone: json.timezone, hours: hours ?? null };
}

export async function getResortHoursToday() {
    return Promise.all(
        Object.values(DISNEYLAND_PARKS).map((id) => getParkHoursToday(id))
    );
}

function normalize(name) {
    return name.toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

export function findRide(attractionName, liveRides) {
    const target = normalize(attractionName);
    return (
        liveRides.find((item) => {
            const live = normalize(item.name);
            return live === target || live.includes(target) || target.includes(live);
        }) ?? null
    );
}

export function matchRides(attractionNames, liveRides) {
    return attractionNames
        .map((attraction) => findRide(attraction, liveRides))
        .filter(Boolean)
        .map((ride) => ({
            name: ride.name,
            status: ride.status,
            waitTime: ride.queue?.STANDBY?.waitTime ?? null,
        }));
}