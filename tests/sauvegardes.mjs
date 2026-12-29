// Sauvegardes : vérification, chiffrement, clé jamais exportée.
import assert from 'node:assert/strict'; import {charger} from './preparer.mjs'; const A=await charger();
let ok=0,ko=0; const t=async(n,f)=>{try{await f();ok++}catch(e){ko++;console.log('KO',n,'→',e.message.slice(0,300))}};
const base=()=>({application:'wonna-grow-up',schema:2,le:'2026-12-01T10:00:00Z',data:{profil:{profil:{poids:79,taille:172,age:21,materiel:[]},poidsHist:[{d:'2026-12-01',p:79}]},entrainement:{seances:[{date:'2026-12-01'}],historiqueCharges:{a:[]},programme:null},reglages:{cle:'sk-secret',proxy:'https://x',ambiance:'clair'},'seances:2026-T3':{seances:[{date:'2026-08-01'}]},'journal:2026-12':{__schema:2,'2026-12-01':{repas:{}}},'photo:2026-12-01:face':{img:'data:'}}});
const bad=(n,f,re)=>t(n,()=>{const b=base();f(b);assert.throws(()=>A.validerSauvegarde(b),re)});
await t('valide',()=>{const v=A.validerSauvegarde(base());assert.deepEqual([v.resume.seances,v.resume.jours,v.resume.pesees,v.resume.photos,v.ignorees],[2,1,1,1,0]);assert.deepEqual(v.data.reglages,{ambiance:'clair'})});
await t('ancien secours',()=>{const b=base();delete b.application;b.secours=true;A.validerSauvegarde(b)});
await bad('autre fichier',b=>{delete b.application},/n'est pas/); await bad('schéma futur',b=>{b.schema=3},/plus récente/); await bad('sans profil',b=>{delete b.data.profil},/profil manque/); await bad('poids absurde',b=>{b.data.profil.profil.poids='abc'},/impossibles/); await bad('historique',b=>{b.data.entrainement.historiqueCharges={a:1}},/illisible/); await bad('programme',b=>{b.data.entrainement.programme={seances:[{}]}},/illisible/); await bad('trimestre',b=>{b.data['seances:2026-T3']={seances:'x'}},/séances/); await bad('journal',b=>{b.data['journal:2026-12']['2026-12-01']=4},/journal/);
for(const x of [null,[],3,'a',{},{data:null}]) await t('rejet '+JSON.stringify(x),()=>assert.throws(()=>A.validerSauvegarde(x)));
await t('clés inconnues',()=>{const b=base();b.data.intrus={};b.data['avant-restauration']={};const v=A.validerSauvegarde(b);assert.equal(v.ignorees,2);assert(!v.data.intrus)});
await t('chiffrement',async()=>{const c=await A.chiffrer(base(),'été 2026');assert(!JSON.stringify(c).includes('profil'));assert.deepEqual(await A.dechiffrer(c,'e\u0301te\u0301 2026'),base());await assert.rejects(A.dechiffrer(c,'faux'),/incorrect/);await assert.rejects(A.dechiffrer({...c,contenu:c.contenu.slice(0,40)},'été 2026'),/incorrect|abîmé/);const d=await A.chiffrer(base(),'été 2026');assert.notEqual(c.contenu,d.contenu)});
await t('csv',()=>{assert.equal(A.celluleCsv('=1+1;x\ny'),"'=1+1,x,y");assert.equal(A.celluleCsv('Riz'),'Riz')});
await t('secrets',()=>assert.deepEqual(A.sansSecrets({cle:'a',proxy:'b',c:1}),{c:1}));
console.log(ok,'ok',ko,'ko');

if(ko)process.exitCode=1;
