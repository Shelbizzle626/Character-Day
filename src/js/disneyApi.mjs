const DISNEY_API = "https://api.disneyapi.dev";

async function getJson(url) {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Disney API error: ${response.status}`);
    return response.json();
}

export async function searchCharacters(name) {
    const url = `${DISNEY_API}/character?name=${encodeURIComponent(name)}`;
    const json = await getJson(url);
    return Array.isArray(json.data) ? json.data : [json.data];
}

export async function getCharacterById(id) {
    const json = await getJson(`${DISNEY_API}/character/${id}`);
    return json.data;
}