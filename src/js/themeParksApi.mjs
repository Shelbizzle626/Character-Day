/**
 * themeParksApi.mjs
 * Everything that talks to the ThemeParks.wiki API (https://api.themeparks.wiki):
 * live ride status, wait times, and today's park hours for the Disneyland
 * Resort. Also matches Disney API attraction names to ThemeParks.wiki rides.
 */

const THEMEPARKS_API = "https://api.themeparks.wiki/v1";

/**
 * ThemeParks.wiki IDs for the two Disneyland Resort parks.
 * Exported so other modules can reuse them instead of copying the long strings.
 */
export const DISNEYLAND_PARKS = {
    disneyland: "7340550b-c14d-4def-80bb-acdb51d49a66",
    californiaAdventure: "832fcd51-ea19-4e77-85c7-75d5843b127c",
};

/**
 * Fetches a URL and returns the parsed JSON, throwing an error on a bad response.
 * @param {string} url - The full request URL
 * @returns {Promise<Object>} The parsed JSON response
 */
async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`ThemeParks API error: ${response.status}`);
    return response.json();
}

/**
 * Gets the live status of every ride and show in one park.
 * Restaurants are filtered out because characters' parkAttractions only
 * list rides and shows.
 * @param {string} parkId - A park ID from DISNEYLAND_PARKS
 * @returns {Promise<Array>} Live entries with status, queue (wait times), etc.
 */
export async function getParkLive(parkId) {
    const json = await getJson(`${THEMEPARKS_API}/entity/${parkId}/live`);
    return json.liveData.filter(
        (item) => item.entityType === "ATTRACTION" || item.entityType === "SHOW"
    );
}

/**
 * Gets live ride and show data for both Disneyland Resort parks as one list.
 * @returns {Promise<Array>} Live entries from both parks
 */
export async function getResortLive() {
    // Request both parks at the same time, then merge the two arrays into one.
    const parks = await Promise.all(
        Object.values(DISNEYLAND_PARKS).map((id) => getParkLive(id))
    );
    return parks.flat();
}

/**
 * Returns today's date in the park's time zone, formatted like "2026-11-29".
 * "Today" has to mean today in California, not wherever the visitor is.
 * The "en-CA" locale is used because Canadian English writes dates in
 * year-month-day order, which matches the API's date format exactly.
 * @param {string} timeZone - e.g. "America/Los_Angeles"
 * @returns {string} Today's date as YYYY-MM-DD
 */
function todayInPark(timeZone) {
    return new Date().toLocaleDateString("en-CA", { timeZone });
}

/**
 * Gets today's operating hours for one park.
 * @param {string} parkId - A park ID from DISNEYLAND_PARKS
 * @returns {Promise<{id: string, name: string, timezone: string, hours: Object|null}>}
 *   The park's info; `hours` is null if the park has no hours listed today
 */
export async function getParkHoursToday(parkId) {
    const json = await getJson(`${THEMEPARKS_API}/entity/${parkId}/schedule`);
    const today = todayInPark(json.timezone);
    const hours = json.schedule.find(
        (day) => day.date === today && day.type === "OPERATING"
    );
    return { id: parkId, name: json.name, timezone: json.timezone, hours: hours ?? null };
}

/**
 * Gets today's hours for both Disneyland Resort parks.
 * @returns {Promise<Array>} One entry per park (see getParkHoursToday)
 */
export async function getResortHoursToday() {
    return Promise.all(
        Object.values(DISNEYLAND_PARKS).map((id) => getParkHoursToday(id))
    );
}

/**
 * Simplifies a ride name so names from the two APIs can be compared.
 * The APIs format names differently (e.g. "and" vs "&"), so this lowercases,
 * turns "&" into "and", strips punctuation, and collapses extra spaces.
 * Example: "Mickey & Minnie's Runaway Railway" → "mickey and minnies runaway railway"
 * @param {string} name - A ride name
 * @returns {string} The normalized name
 */
function normalize(name) {
    return name.toLowerCase()
        .replace(/&/g, "and")
        .replace(/[^a-z0-9 ]/g, "")
        .replace(/\s+/g, " ")
        .trim();
}

/**
 * Finds the live ThemeParks.wiki entry for a Disney API attraction name.
 * A ride matches if the normalized names are equal or one contains the
 * other, which handles small differences like extra words in one API.
 * @param {string} attractionName - A name from a character's parkAttractions list
 * @param {Array} liveRides - Live rides and shows from getResortLive()
 * @returns {Object|null} The matching live ride, or null if it isn't at Disneyland
 */
export function findRide(attractionName, liveRides) {
    const target = normalize(attractionName);
    return (
        liveRides.find((item) => {
            const live = normalize(item.name);
            return live === target || live.includes(target) || target.includes(live);
        }) ?? null
    );
}