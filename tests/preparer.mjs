/* L'application est un seul fichier sans export : ce script en fabrique une copie
   de test, avec les fonctions de calcul exportées, dans node_modules. */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

export const RACINE = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
export const SOURCE = fs.readFileSync(path.join(RACINE, "src/App.jsx"), "utf8");
const NOMS = `MANIERES, TECHNIQUES, PLACE_TECHNIQUE, techniquePossible, poserTechnique, techniquesPour, genererProgramme, prochaineSerie, exById, SPLITS, NIVEAUX, PROFIL_DEFAUT, evaluerReadiness, scoreRegularite, joursConsecutifsEntraines, todayKey, EXERCICES, migrer, JOURS, detecterStagnation, trouverRemplacants, seanceBrouillonValide, enregistrerSeance, FAITS, PUBLICATIONS, POLE_SCIENTIFIQUE, CONTROLES, ANATOMIE, MUSCLES, PREUVE, STATUT_REGLE, chercherFaits, PHASES, DUREES_CYCLE, construireCycle, creerCycle, semaineDuCycle, pointDuCycle, deciderCycle, bilanFinal, seriesEchauffement, tendancePct, OBJECTIFS_ENTRAINEMENT, BIOMECA, biomecanique, exercicesProches, comparerExercices, alternativesMateriel, ARTICULATIONS, articulationsDe, NERFS, RESISTANCES, PICS, LONGUEURS, depenseReelle, pointDepense, deciderDepense, tendancePoids, pointNutrition, finirJournee, dureeNuit, bilanSommeil, recuperationMuscles, pointRecuperation, SIGNAUX, CONSIGNES, niveauxSignales, seanceSuspendue, calculBesoins, objectifsDuJour, totauxJour, BASE_FOODS, RECETTES, recettesCompatibles, bmr, GROUPES_MUSCULAIRES, COMPLEMENTS, ajusterDroite, serieAnalysee, etatDroite, progressionExercice, progressions, progressionGroupes, phraseProgression, projeter, hypothesesPlateau, HYPOTHESES, testEnCours, lancerTest, bilanTest, finirTest, saisiesSuspectes, ecarterSaisie, habitudes, lundiDe, noterMesures, historiqueMesure, evolutionMesures, pointMesures, qualiteDonnees, lireClePhoto, recordsPersonnels, memoireDe, bilanSeance, deciderProposition, reprendreDecision, suiteDecision, serieAdaptee, haussesDe, effetFacteur, apprentissages, trancherRegle, oublierRegle, journalDecisions, fiabilite, memoirePourCoach, reunirEquipe, dossierDe, aiguiller, dangerDans, EQUIPE, POLES, AVIS, MISSIONS, vuePour, controlerCoach, refusAction, exerciceCite, lireQuestion, LECTURES, ACTIONS_COACH, prochaineSeance, noterEquipe, oublierEquipe, plancherCalories, totalSeries, validerSauvegarde, chiffrer, dechiffrer, celluleCsv, sansSecrets, secretsDe, recettePortion, genererSemaine, mesurerProgramme, familleSplit, FAMILLES_SPLIT, GROUPES_SUIVIS, SEANCE_REPERE, MOUVEMENTS, mouvementDe, poseA, corps3D, reposOs, OS3, V3, mm, mt, mv, rotX, rotY, encombrement, avancement`;

export async function charger() {
  const sortie = path.join(RACINE, `node_modules/.tests-${process.pid}.mjs`);
  await build({
    stdin: { contents: `${SOURCE}\nexport { ${NOMS} };`, loader: "jsx", resolveDir: path.join(RACINE, "src"), sourcefile: "App.jsx" },
    bundle: true, platform: "node", format: "esm", external: ["three", "recharts", "react", "lucide-react"], outfile: sortie, logLevel: "warning",
  });
  try { return await import(sortie); } finally { fs.rmSync(sortie, { force: true }); }
}
