import { getLocalStorage, setLocalStorage } from "./utils.mjs";

const FAVORITES_KEY = "cd-favorites";

export function getFavorites() {
    return getLocalStorage(FAVORITES_KEY) ?? [];
}

export function isFavorite(id) {
    return getFavorites().some((fav) => fav.id === Number(id));
}

export function toggleFavorite(character) {
    const favorites = getFavorites();
    const id = Number(character._id);
    const index = favorites.findIndex((fav) => fav.id === id);

    if (index >= 0) {
        favorites.splice(index, 1);
        setLocalStorage(FAVORITES_KEY, favorites);
        return false;
    }

    favorites.push({ id, name: character.name, imageUrl: character.imageUrl ?? "" });
    setLocalStorage(FAVORITES_KEY, favorites);
    return true;
}

export function removeFavorite(id) {
    const favorites = getFavorites().filter((fav) => fav.id !== Number(id));
    setLocalStorage(FAVORITES_KEY, favorites);
}