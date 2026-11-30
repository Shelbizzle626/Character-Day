import { getLocalStorage, setLocalStorage } from "./utils.mjs";

const DAY_KEY = "cd-character-day";

export function getDayList() {
    return getLocalStorage(DAY_KEY) ?? [];
}

export function isInDay(rideId) {
    return getDayList().some((ride) => ride.id === rideId);
}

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

export function removeRide(rideId) {
    const list = getDayList().filter((ride) => ride.id !== rideId);
    setLocalStorage(DAY_KEY, list);
}