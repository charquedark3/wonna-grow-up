/* Service worker — mode hors connexion.
   Stratégie : le réseau d'abord, le cache en secours. L'application reste
   utilisable dans une salle sans réseau, et se met à jour dès qu'il revient. */

const CACHE = "wgu-v3";

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./", "./index.html", "./manifest.json"])
    // Les scripts de la page sont rangés dès l'installation, sinon le premier
    // lancement hors connexion n'aurait que la page vide.
    .then(() => c.match("./index.html")).then((r) => r.text())
    .then((html) => c.addAll([...html.matchAll(/(?:src|href)="([^"]*\/assets\/[^"]+)"/g)].map((m) => m[1])))
    .catch(() => {})));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches.keys().then((cles) => Promise.all(cles.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

/* Réseau trop lent : en salle, une connexion qui ne répond pas est pire que pas
   de connexion. Au bout de ce délai, on sert la copie locale. */
const ATTENTE_MS = 3000;

const ranger = (req, rep) => {
  if (rep && rep.status === 200 && rep.type === "basic") {
    const copie = rep.clone();
    caches.open(CACHE).then((c) => c.put(req, copie)).catch(() => {});
  }
  return rep;
};

async function reseauPuisCache(req, secours) {
  const reseau = fetch(req).then((rep) => ranger(req, rep));
  reseau.catch(() => {});
  const local = (await caches.match(req)) || (secours && (await caches.match(secours)));
  if (!local) return reseau;
  const delai = new Promise((ok) => setTimeout(() => ok(local), ATTENTE_MS));
  return Promise.race([reseau.catch(() => local), delai]);
}

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  // On ne met jamais en cache les appels au modèle : une réponse de coach
  // figée serait pire que pas de réponse du tout.
  if (url.hostname === "api.anthropic.com" || url.pathname.startsWith("/api/")) return;
  if (url.origin !== self.location.origin) return;

  // Fichiers de build : leur nom change avec leur contenu, la copie est sûre.
  if (url.pathname.includes("/assets/")) {
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((rep) => ranger(req, rep))));
    return;
  }
  // La page de secours ne remplace qu'une page, jamais un script ou une image.
  e.respondWith(reseauPuisCache(req, req.mode === "navigate" ? "./index.html" : null));
});
