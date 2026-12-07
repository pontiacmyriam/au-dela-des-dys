import { buildIntroProgression } from './curatedProgression.js';

// Local preference only. No school level, difficulty or answers are sent
// to analytics; only the selected exercise route is retained on the device.
export const PROFILE_ROUTES = ['foundations', 'reading', 'spelling'];
export function recommendRoute({ level, focus, reading, writing }) {
  if (focus === 'sounds' || reading === 'not-yet' || (level === 'cp-ce1' && reading === 'help')) return 'foundations';
  if (focus === 'spelling' || writing === 'not-yet' || writing === 'help') return 'spelling';
  if (level === 'college' || level === 'ce2-cm2' || focus === 'reading') return 'reading';
  return 'foundations';
}

// The free trial always occupies the same 22 existing slots; these are
// deliberately curated samples, not a general premium entitlement.
const SPELLING_SAMPLES = [
  ['premiers_sons', 'Écris le mot école'],
  ['premiers_sons', 'Écris le mot père'],
  ['premiers_sons', 'Écris le mot forêt'],
  ['premiers_sons', 'Écris le mot pâte'],
  ['premiers_sons', 'Écris le mot côte'],
  ['premiers_sons', 'Écris le mot éléphant'],
  ['sons_complexes', 'Écris le mot bateau'],
  ['sons_complexes', 'Écris le mot agneau'],
  ['sons_avances', 'Écris le mot photo'],
  ['sons_avances', 'Écris le mot science'],
  ['sons_avances', 'Écris le mot guitare'],
  ['sons_avances', 'Écris le mot gentil'],
  ['sons_avances', 'Écris le mot nation'],
  ['mots', 'Écris le mot chanter'],
  ['mots', 'Écris le mot heureux'],
  ['phrases', 'Lis cette phrase la maîtresse explique la leçon'],
  ['phrases', 'Lis cette phrase un élève lève la main'],
  ['phrases', "Écris la phrase la forêt est jolie"],
  ['phrases', "Écris la phrase l'éléphant est joli"],
  ['sons_avances', 'Écris la phrase la photo est au tableau'],
  ['lecture_fluide', 'Lis cette phrase les élèves écoutent la leçon en silence'],
  ['lecture_fluide', 'Lis cette phrase les élèves écrivent une dictée sur leur cahier propre'],
];
const READING_SAMPLES = [
  ['phrases', 'Lis cette phrase le chat boit du lait'],
  ['phrases', 'Lis cette phrase la pluie tombe fort'],
  ['phrases', 'Lis cette phrase un train passe vite'],
  ['phrases', 'Lis cette phrase la mer est belle'],
  ['phrases', 'Lis cette phrase une étoile brille la nuit'],
  ['phrases', 'Lis cette phrase un cheval court dans le pré'],
  ['phrases', 'Lis cette phrase la maîtresse explique la leçon'],
  ['phrases', 'Lis cette phrase un élève lève la main'],
  ['phrases', 'Lis cette phrase la voiture roule lentement'],
  ['lecture_fluide', 'Lis cette phrase un enfant lit son livre'],
  ['lecture_fluide', 'Lis cette phrase les élèves écoutent la leçon en silence'],
  ['lecture_fluide', "Lis cette phrase le facteur apporte une lettre aujourd'hui"],
  ['premiers_sons', 'Écris le mot forêt'],
  ['sons_complexes', 'Écris le mot bateau'],
  ['lecture_fluide', 'Lis cette phrase les enfants jouent ensemble dans la cour'],
  ['lecture_fluide', 'Lis cette phrase un train passe très vite sur la voie'],
  ['lecture_fluide', 'Lis cette phrase le soleil se couche derrière les montagnes'],
  ['lecture_fluide', 'Lis cette phrase la maîtresse demande aux élèves de ranger leur cahier'],
  ['lecture_fluide', 'Lis cette phrase un petit oiseau construit son nid avec des brindilles'],
  ['lecture_fluide', 'Lis cette phrase la pluie tombe fort mais les fleurs restent debout'],
  ['lecture_fluide', 'Lis cette phrase les élèves écrivent une dictée sur leur cahier propre'],
  ['lecture_fluide', 'Lis cette phrase une fille lit un poème devant toute la classe'],
];
export function buildProfileProgression(data, route) {
  if (route !== 'reading' && route !== 'spelling') return buildIntroProgression(data);
  const samples = route === 'spelling' ? SPELLING_SAMPLES : READING_SAMPLES;
  return samples.map(([folder, text]) => {
    const item = data?.[folder]?.find(entry => entry.texte === text);
    if (!item) throw new Error(`Activité de démonstration manquante : ${folder}/${text}`);
    return { ...item };
  });
}
