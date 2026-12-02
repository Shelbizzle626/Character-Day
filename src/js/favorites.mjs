/**
 * favorites.mjs
 * Saves, checks, and removes favorite characters in localStorage.
 * Used by the search page, the character page, and the Favorites page.
 *
 * Each favorite is stored as { id, name, imageUrl } so the Favorites page
 * can show the list without calling the API again.
 */

import { getLocalStorage, setLocalStorage } from "./utils.mjs";

// The "cd-" prefix keeps this key from colliding with other projects on localhost.
const FAVORITES_KEY = "cd-favorites";

/**
 * Gets all saved favorites.
 * @returns {Array<{id: number, name: string, imageUrl: string}>} The favorites (empty if none)
 */
export function getFavorites() {
    return getLocalStorage(FAVORITES_KEY) ?? [];
}

/**
 * Checks whether a character is saved as a favorite.
 * Number() is needed because IDs from the URL or data attributes are text
 * ("4703"), while the API's IDs are numbers (4703).
 * @param {string|number} id - The character's ID
 * @returns {boolean} True if the character is a favorite
 */
export function isFavorite(id) {
    return getFavorites().some((fav) => fav.id === Number(id));
}

/**
 * Adds a character to favorites, or removes them if they're already saved.
 * @param {Object} character - A character from the Disney API (needs _id, name, imageUrl)
 * @returns {boolean} True if the character is now a favorite, false if removed
 */
export function toggleFavorite(character) {
    const favorites = getFavorites();
    const id = Number(character._id);
    const index = favorites.findIndex((fav) => fav.id === id);

    // Already saved: remove it.
    if (index >= 0) {
        favorites.splice(index, 1);
        setLocalStorage(FAVORITES_KEY, favorites);
        return false;
    }

    // Not saved yet: store only what the Favorites page needs.
    favorites.push({ id, name: character.name, imageUrl: character.imageUrl ?? "" });
    setLocalStorage(FAVORITES_KEY, favorites);
    return true;
}

/**
 * Removes a character from favorites.
 * @param {string|number} id - The character's ID
 */
export function removeFavorite(id) {
    const favorites = getFavorites().filter((fav) => fav.id !== Number(id));
    setLocalStorage(FAVORITES_KEY, favorites);
}