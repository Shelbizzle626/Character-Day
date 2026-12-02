/**
 * disneyApi.mjs
 * Everything that talks to the Disney API (https://disneyapi.dev).
 * Pages call these functions instead of using fetch directly, so all the
 * Disney API details live in one place.
 */

const DISNEY_API = "https://api.disneyapi.dev";

/**
 * Fetches a URL and returns the parsed JSON, throwing an error on a bad response.
 * @param {string} url - The full request URL
 * @returns {Promise<Object>} The parsed JSON response
 */
async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Disney API error: ${response.status}`);
    return response.json();
}

/**
 * Searches for characters by name.
 * @param {string} name - The name to search for (partial names work)
 * @returns {Promise<Array>} Matching characters (an empty array if none)
 */
export async function searchCharacters(name) {
    // encodeURIComponent makes spaces and symbols safe in a URL ("Mickey Mouse" → "Mickey%20Mouse").
    const url = `${DISNEY_API}/character?name=${encodeURIComponent(name)}`;
    const json = await getJson(url);
    // The API returns an array for several matches but a single object for
    // exactly one match, so wrap a single object in an array. That way the
    // pages can always treat the result as a list.
    return Array.isArray(json.data) ? json.data : [json.data];
}

/**
 * Gets one character by ID.
 * Note: the API's own `url` field says /characters/ (plural), but this
 * endpoint is /character/ (singular).
 * @param {string|number} id - The character's _id
 * @returns {Promise<Object>} The character
 */
export async function getCharacterById(id) {
    const json = await getJson(`${DISNEY_API}/character/${id}`);
    return json.data;
}