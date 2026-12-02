/**
 * characterDay.mjs
 * Manages the "My Character Day" ride list in localStorage: adding,
 * removing, reordering, marking rides done, and clearing the list.
 *
 * Each saved ride looks like:
 * { id, name, parkId, characterId, characterName, done }
 * `id` and `parkId` are ThemeParks.wiki IDs (text, not numbers).
 */

import { getLocalStorage, setLocalStorage } from "./utils.mjs";

const DAY_KEY = "cd-character-day";

/**
 * Gets every ride in My Character Day, in the user's chosen order.
 * @returns {Array<Object>} The saved rides (empty if none)
 */
export function getDayList() {
    return getLocalStorage(DAY_KEY) ?? [];
}

/**
 * Checks whether a ride is already in My Character Day.
 * @param {string} rideId - The ThemeParks.wiki ride ID
 * @returns {boolean} True if the ride is saved
 */
export function isInDay(rideId) {
    return getDayList().some((ride) => ride.id === rideId);
}

/**
 * Adds a ride to My Character Day, or removes it if it's already there.
 * A ride can only be saved once; it remembers the character it was added from.
 * @param {Object} ride - A live ride from ThemeParks.wiki (needs id, name, parkId)
 * @param {Object} character - The Disney API character the ride was added from
 * @returns {boolean} True if the ride is now in the list, false if removed
 */
export function toggleRide(ride, character) {
    const list = getDayList();
    const index = list.findIndex((item) => item.id === ride.id);

    if (index >= 0) {
        list.splice(index, 1);
        setLocalStorage(DAY_KEY, list);
        return false;
    }

    list.push({
        id: ride.id,
        name: ride.name,
        parkId: ride.parkId,
        characterId: Number(character._id),
        characterName: character.name,
    });
    setLocalStorage(DAY_KEY, list);
    return true;
}

/**
 * Moves a ride up or down one spot within its own park.
 * Rides are stored in one list but shown grouped by park, so swapping with
 * the very next item could swap with a ride in the other park, and nothing
 * would visibly change. The while loop skips past other parks' rides to
 * find the next ride in the same park.
 * @param {string} rideId - The ride to move
 * @param {number} direction - -1 to move up, 1 to move down
 */
export function moveRide(rideId, direction) {
    const list = getDayList();
    const index = list.findIndex((ride) => ride.id === rideId);
    if (index < 0) return;

    const parkId = list[index].parkId;
    let target = index + direction;
    while (target >= 0 && target < list.length && list[target].parkId !== parkId) {
        target += direction;
    }
    // Already first or last in its park: nothing to swap with.
    if (target < 0 || target >= list.length) return;

    // Destructuring swap: exchange the two rides without a temporary variable.
    [list[index], list[target]] = [list[target], list[index]];
    setLocalStorage(DAY_KEY, list);
}

/**
 * Marks a ride as done, or un-marks it.
 * Rides saved before this feature existed have no `done` field; undefined
 * counts as false, so the first toggle sets it to true.
 * @param {string} rideId - The ride to toggle
 * @returns {boolean} True if the ride is now done
 */
export function toggleDone(rideId) {
    const list = getDayList();
    // find() returns the actual object in `list`, so changing it changes the list.
    const ride = list.find((item) => item.id === rideId);
    if (!ride) return false;

    ride.done = !ride.done;
    setLocalStorage(DAY_KEY, list);
    return ride.done;
}

/** Removes every ride from My Character Day. */
export function clearDay() {
    setLocalStorage(DAY_KEY, []);
}

/**
 * Removes one ride from My Character Day.
 * @param {string} rideId - The ride to remove
 */
export function removeRide(rideId) {
    const list = getDayList().filter((ride) => ride.id !== rideId);
    setLocalStorage(DAY_KEY, list);
}