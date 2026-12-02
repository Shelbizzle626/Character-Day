/**
 * favorites.js
 * Script for the Favorites page (favorites.html). Lists the saved favorite
 * characters from localStorage, with a Remove button on each card.
 */

import { loadHeaderFooter } from "./utils.mjs";
import { getFavorites, removeFavorite } from "./favorites.mjs";

loadHeaderFooter();

const list = document.querySelector("#favorites-list");
const status = document.querySelector("#favorites-status");

/**
 * Builds one favorite character card.
 * @param {{id: number, name: string, imageUrl: string}} fav - A saved favorite
 * @param {number} index - The card's position, used by CSS (--i) to stagger the fade-in animation
 * @returns {string} HTML for the card
 */
function favoriteCardTemplate(fav, index) {
    const image = fav.imageUrl
        ? `<img src="${fav.imageUrl}" alt="${fav.name}" loading="${index < 4 ? "eager" : "lazy"}">`
        : "";

    return `
    <li class="result-card" style="--i: ${index}">
      <a href="character.html?id=${fav.id}">
        ${image}
        <span>${fav.name}</span>
      </a>
      <button type="button" class="remove-btn" data-id="${fav.id}"
        aria-label="Remove ${fav.name} from favorites">Remove</button>
    </li>`;
}

/**
 * Shows the saved favorites, or a helpful message if there aren't any.
 * Called again after each removal to redraw the list.
 */
function renderFavorites() {
    const favorites = getFavorites();

    if (favorites.length === 0) {
        status.innerHTML = `You haven't saved any favorites yet. <a href="index.html">Search for a character</a> and tap ☆ Favorite.`;
        list.innerHTML = "";
        return;
    }

    status.textContent = `${favorites.length} favorite${favorites.length === 1 ? "" : "s"}`;
    list.innerHTML = favorites.map(favoriteCardTemplate).join("");
}

// One listener on the list handles every Remove button (event delegation).
// This keeps working after renderFavorites() rebuilds the buttons.
list.addEventListener("click", (event) => {
    const button = event.target.closest(".remove-btn");
    if (!button) return;

    removeFavorite(button.dataset.id);
    renderFavorites();
});

renderFavorites();