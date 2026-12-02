import { getLocalStorage, setLocalStorage } from "./utils.mjs";

const RECENT_KEY = "cd-recent-searches";
const MAX_RECENT = 5;

export function getRecentSearches() {
    return getLocalStorage(RECENT_KEY) ?? [];
}

export function addRecentSearch(term) {
    const recent = getRecentSearches().filter(
        (item) => item.toLowerCase() !== term.toLowerCase()
    );
    recent.unshift(term);
    setLocalStorage(RECENT_KEY, recent.slice(0, MAX_RECENT));
}

export function clearRecentSearches() {
    setLocalStorage(RECENT_KEY, []);
}