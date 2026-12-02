/**
 * recentSearches.mjs
 * Remembers the user's last few successful searches in localStorage so the
 * search page can show them as tappable chips.
 */

import { getLocalStorage, setLocalStorage } from "./utils.mjs";

const RECENT_KEY = "cd-recent-searches";
// Five chips fit on about two lines on a phone.
const MAX_RECENT = 5;

/**
 * Gets the saved recent searches, newest first.
 * @returns {Array<string>} The recent search terms (empty if none)
 */
export function getRecentSearches() {
    return getLocalStorage(RECENT_KEY) ?? [];
}

/**
 * Saves a search term to the front of the recent list.
 * Any earlier copy of the same term (ignoring capital letters) is removed
 * first, so "mickey" and "Mickey" don't both show up. Only the newest
 * MAX_RECENT terms are kept.
 * @param {string} term - The search term
 */
export function addRecentSearch(term) {
    const recent = getRecentSearches().filter(
        (item) => item.toLowerCase() !== term.toLowerCase()
    );
    recent.unshift(term);
    setLocalStorage(RECENT_KEY, recent.slice(0, MAX_RECENT));
}

/** Removes all recent searches. */
export function clearRecentSearches() {
    setLocalStorage(RECENT_KEY, []);
}