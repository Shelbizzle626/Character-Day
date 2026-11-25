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
                main: resolve(__dirname, "src/index.html"),
                favorites: resolve(__dirname, "src/favorites.html"),
                characterDay: resolve(__dirname, "src/character-day.html"),
                character: resolve(__dirname, "src/character.html"),
            }
        }
    }
})