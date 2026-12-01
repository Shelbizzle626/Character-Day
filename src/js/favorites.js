import { loadHeaderFooter } from "./utils.mjs";
import { getFavorites, removeFavorite } from "./favorites.mjs";

loadHeaderFooter();

const list = document.querySelector("#favorites-list");
const status = document.querySelector("#favorites-status");

function favoriteCardTemplate(fav, index) {
    const image = fav.imageUrl
        ? `<img src="${fav.imageUrl}" alt="${fav.name}" loading="lazy">`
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

function renderFavorites() {
    const favorites = getFavorites();

    if (favorites.length === 0) {
        status.innerHTML = `You haven't saved any favorites yet. <a href="index.html">Search for a character</a> and click ☆ Add to Favorites.`;
        list.innerHTML = "";
        return;
    }

    status.textContent = `${favorites.length} favorite${favorites.length === 1 ? "" : "s"}`;
    list.innerHTML = favorites.map(favoriteCardTemplate).join("");
}

list.addEventListener("click", (event) => {
    const button = event.target.closest(".remove-btn");
    if (!button) return;

    removeFavorite(button.dataset.id);
    renderFavorites();
});

renderFavorites();