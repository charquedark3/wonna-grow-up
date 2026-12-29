/* Service worker — mode hors connexion.
   Stratégie : le réseau d'abord, le cache en secours. L'application reste
   utilisable dans une salle sans réseau, et se met à jour dès qu'il revient. */

const CACHE = "wgu-v4";

/* Range tous les fichiers de la version en cours, puis retire ceux des versions
   dépassées. La version précédente est gardée : une page encore ouverte peut en
   avoir besoin. */
async function rangerVersion() {
  const c = await caches.open(CACHE);
  const rep = await fetch("./precache.json", { cache: "no-store" });
  if (!rep.ok || !(rep.headers.get("content-type") || "").includes("json")) return true;
  const texte = await rep.text(), liste = JSON.parse(texte);
  const ancienne = await c.match("./precache.json"), texteAvant = ancienne ? await ancienne.text() : "[]";
  const manquants = [];
  for (const f of liste) if (!(await c.match("./" + f))) manquants.push(f);
  if (texte === texteAvant && !manquants.length) return true;
  const reussis = await Promise.all(manquants.map((f) => fetch("./" + f).then((r) => (estFichier(r) ? c.put("./" + f, r).then(() => true) : false)).catch(() => false)));
  if (reussis.includes(false)) return false;
  const garder = new Set([...liste, ...JSON.parse(texteAvant)].map((f) => new URL("./" + f, self.location).href));
  for (const req of await c.keys()) if (req.url.includes("/assets/") && !garder.has(req.url)) await c.delete(req);
  await c.put("./precache.json", new Response(texte, { headers: { "Content-Type": "application/json" } }));
  return true;
}

/* Une seule page est gardée, quelle que soit l'adresse ouverte, et seulement
   quand tous ses fichiers le sont : hors connexion, une page sans ses scripts
   serait un écran blanc. */
const PAGE = "./index.html";
const garderPage = async (rep) => { if (estFichierPage(rep) && (await rangerVersion())) await (await caches.open(CACHE)).put(PAGE, rep); };
const estFichierPage = (r) => !!r && r.status === 200 && !r.redirected && (r.headers.get("content-type") || "").includes("text/html");

/* L'hébergeur répond par la page d'accueil quand un fichier n'existe plus : la
   ranger sous le nom d'un script casserait l'application pour longtemps. */
const estFichier = (r) => !!r && r.status === 200 && !(r.headers.get("content-type") || "").includes("text/html");

self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(["./manifest.json"])).then(() => fetch("./", { cache: "no-store" })).then(garderPage).catch(() => {}));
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

async function reseauPuisCache(e, page) {
  const req = e.request, reseau = fetch(req);
  e.waitUntil(reseau.then((rep) => (page ? garderPage(rep.clone()) : ranger(req, rep))).catch(() => {}));
  const local = await caches.match(page ? PAGE : req);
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
    e.respondWith(caches.match(req).then((r) => r || fetch(req).then((rep) => (estFichier(rep) ? ranger(req, rep) : new Response("", { status: 404 })))));
    return;
  }
  // La page de secours ne remplace qu'une page, jamais un script ou une image.
  e.respondWith(reseauPuisCache(e, req.mode === "navigate"));
});
