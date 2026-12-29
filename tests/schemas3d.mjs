/* Les 299 schémas 3D : chaque exercice a son mouvement, les mains et les pieds
   atteignent leur appui, rien ne traverse le sol et le corps touche les coussins. */
import { charger } from "./preparer.mjs";
const A = await charger(), { V3, mm, mt, mv } = A;
let ok = 0, ko = 0; const verifier = (nom, bien, detail = "") => { if (bien) ok++; else { ko++; console.log("KO", nom, detail); } };
const C = A.corps3D(), R = A.reposOs(), noms = [];
A.OS3.forEach((n, i) => { noms[C.noOs(n, 1)] = n; if (i >= 5) noms[C.noOs(n, -1)] = n + "2"; });
verifier("corps", C.peau.pos.length > 60000 && !C.peau.pos.some(Number.isNaN));
const peau = (g, P) => {
  const T = noms.map((n) => { const [r, o] = R[n], [p, q] = P.os[n], m = mm(p, mt(r)); return [m, V3.su(q, mv(m, o))]; }), l = [];
  for (let s = 0; s < g.pos.length / 3; s += 4) { const v = [g.pos[s * 3], g.pos[s * 3 + 1], g.pos[s * 3 + 2]], r = [0, 0, 0]; for (let k = 0; k < 4; k++) { const w = g.poids[s * 4 + k]; if (!w) continue; const [m, o] = T[g.os[s * 4 + k]], q = mv(m, v); for (let i = 0; i < 3; i++) r[i] += w * (q[i] + o[i]); } l.push(r); }
  return l;
};
const ids = new Set(A.EXERCICES.map((e) => e.id));
verifier("aucun mouvement orphelin", Object.keys(A.MOUVEMENTS).every((i) => ids.has(i)));
for (const e of A.EXERCICES) {
  verifier(`${e.id} mouvement propre`, !!A.MOUVEMENTS[e.id]);
  const m = A.mouvementDe(e.id, e.pattern), appui = {}; let sol = 9, jambe = 0, main = 0, nan = false, nb = null;
  for (let k = 0; k <= 10; k++) {
    const P = A.poseA(m, k / 10), E = m.e(P, k / 10); if (/null|NaN/.test(JSON.stringify([P.os, E]))) nan = true;
    if (nb == null) nb = E.length; else if (nb !== E.length) nan = true;
    if (P.err > 0.002 && P.ou) { if (P.ou[0] === "jambe") jambe = Math.max(jambe, P.err); else if (m.k.some((q) => q.A.poignet || q.A2?.poignet)) main = Math.max(main, P.err); }
    if (k % 5) continue;
    const V = [...peau(C.peau, P), ...peau(C.pieds, P)]; V.forEach((v) => { sol = Math.min(sol, v[1]); });
    E.forEach((q, i) => { if (q[0] !== "b" || q[3] !== "sangle") return; const h = q[2].map((x) => x / 2), M = mt(mm(A.rotX(q[4] || 0), A.rotY(q[5] || 0))); let d = 9; for (const v of V) { const l = mv(M, V3.su(v, q[1])); d = Math.min(d, Math.max(Math.abs(l[0]) - h[0], Math.abs(l[1]) - h[1], Math.abs(l[2]) - h[2])); } appui[i] = Math.min(appui[i] ?? 9, d); });
  }
  verifier(`${e.id} calcul`, !nan); verifier(`${e.id} pieds atteignent l'appui`, jambe < 0.026, jambe.toFixed(3)); verifier(`${e.id} mains atteignent l'appui`, main < 0.04, main.toFixed(3));
  verifier(`${e.id} ne traverse pas le sol`, sol > -0.035, sol.toFixed(3));
  const loin = Object.entries(appui).filter(([, d]) => d > 0.03); verifier(`${e.id} touche les coussins`, !loin.length, JSON.stringify(loin));
  const b = A.encombrement(m); verifier(`${e.id} cadrage`, b.hi.every((v, i) => v - b.lo[i] > 0.1 && v - b.lo[i] < 3.6), JSON.stringify(b));
  verifier(`${e.id} boucle sans saut`, m.cycle ? JSON.stringify(A.poseA(m, 0).g) === JSON.stringify(A.poseA(m, 1).g) || V3.no(V3.su(A.poseA(m, 0).g[0], A.poseA(m, 0.9999).g[0])) < 0.01 : A.avancement(m, 0) < 0.01 && A.avancement(m, 0.999) < 0.01);
}
console.log(ok, "ok", ko, "ko"); process.exit(ko ? 1 : 0);
