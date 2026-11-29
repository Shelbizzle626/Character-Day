import { loadHeaderFooter } from "./utils.mjs";

loadHeaderFooter();


import { getCharacterById } from "./disneyApi.mjs";
import { getResortLive, matchRides } from "./themeParksApi.mjs";

const mickey = await getCharacterById(4703);
const live = await getResortLive();
console.log("live items:", live.length);
console.log("Mickey's Disneyland rides:", matchRides(mickey.parkAttractions, live));