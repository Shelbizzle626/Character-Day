import { resolve } from "path";
import { defineConfig } from "vite";

export default defineConfig({
    root: "src/",
    base: "/Character-Day/",
    build: {
        outDir: "../dist",
        emptyOutDir: true,
        rollupOptions: {
            input: {
                main: resolve(import.meta.dirname, "src/index.html"),
                favorites: resolve(import.meta.dirname, "src/favorites.html"),
                characterDay: resolve(import.meta.dirname, "src/character-day.html"),
                character: resolve(import.meta.dirname, "src/character.html"),
            }
        }
    }
})