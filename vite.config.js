import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

/* Liste des fichiers de la version, lue par le service worker : elle lui permet
   de tout ranger pour le hors connexion et de jeter les versions dépassées. */
const listeHorsConnexion = {
  name: "liste-hors-connexion",
  generateBundle(_, sortie) {
    const fichiers = Object.keys(sortie).filter((f) => f.startsWith("assets/") && !/vietnamese|latin-ext/.test(f)).sort();
    this.emitFile({ type: "asset", fileName: "precache.json", source: JSON.stringify(fichiers) });
  },
};

export default defineConfig({
  plugins: [react(), listeHorsConnexion],
  base: "./",
});
