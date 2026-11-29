import { loadHeaderFooter, getParam } from "./utils.mjs";
import { getCharacterById } from "./disneyApi.mjs";

loadHeaderFooter();

const container = document.querySelector("#character-details");

function listSection(title, items) {
    if (!items || items.length === 0) return "";
    return `
    <section class="detail-list">
      <h2>${title}</h2>
      <ul>${items.map((item) => `<li>${item}</li>`).join("")}</ul>
    </section>`;
}

function characterTemplate(character) {
    const image = character.imageUrl
        ? `<img src="${character.imageUrl}" alt="${character.name}" class="character-image">`
        : "";

    return `
    <h1>${character.name}</h1>
    ${image}
    ${listSection("Films", character.films)}
    ${listSection("TV Shows", character.tvShows)}
    ${listSection("Park Attractions", character.parkAttractions)}
  `;
}

async function init() {
    const id = getParam("id");

    if (!id) {
        container.innerHTML = `<p>No character selected. <a href="index.html">Search for one</a>.</p>`;
        return;
    }

    try {
        const character = await getCharacterById(id);
        if (!character || !character.name) throw new Error("Character not found");

        document.title = `${character.name} | Character Day`;
        container.innerHTML = characterTemplate(character);
    } catch (error) {
        console.error(error);
        container.innerHTML = `<p>Sorry, we couldn't find that character. <a href="index.html">Try another search</a>.</p>`;
    }
}

init();