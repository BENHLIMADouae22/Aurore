import type { MovementDefinition } from '@/types';

/**
 * Conseils généraux de bien-être au bureau. Ils ne remplacent pas un avis
 * médical : en cas de douleur inhabituelle, on s'arrête.
 */
export const MOVEMENTS: MovementDefinition[] = [
  {
    id: 'walk',
    name: 'Marche courte',
    family: 'circulation',
    durationSeconds: 180,
    steps: [
      'Levez-vous et posez les pieds bien à plat.',
      'Marchez d’un pas tranquille dans le couloir, jusqu’à la fenêtre ou autour de la pièce.',
      'Respirez par le nez, épaules relâchées.',
      'Revenez à votre bureau en gardant le buste droit.',
    ],
    repetitions: '3 minutes',
    safety: 'Gardez un rythme confortable, sans essoufflement.',
    alt: 'Silhouette de femme marchant, un bras en avant, l’autre en arrière.',
  },
  {
    id: 'ankle-circles',
    name: 'Rotations des chevilles',
    family: 'circulation',
    durationSeconds: 120,
    steps: [
      'Assise, décollez un pied du sol.',
      'Dessinez des cercles lents avec la pointe du pied, 10 fois dans un sens.',
      'Inversez le sens, 10 fois encore.',
      'Changez de pied.',
    ],
    repetitions: '10 cercles par sens et par pied',
    safety: 'Mouvement lent : la cheville ne doit jamais claquer ni forcer.',
    alt: 'Jambe assise avec le pied qui décrit un cercle, flèche circulaire autour de la cheville.',
  },
  {
    id: 'calf-raises',
    name: 'Élévations des mollets',
    family: 'circulation',
    durationSeconds: 120,
    steps: [
      'Debout derrière votre chaise, mains posées sur le dossier.',
      'Montez lentement sur la pointe des pieds.',
      'Tenez une seconde en haut, puis redescendez sans poser brusquement les talons.',
      'Enchaînez 15 répétitions.',
    ],
    repetitions: '2 séries de 15',
    safety: 'Tenez-vous à un appui stable pour ne pas perdre l’équilibre.',
    alt: 'Silhouette debout sur la pointe des pieds, mains sur le dossier d’une chaise.',
  },
  {
    id: 'hamstring-stretch',
    name: 'Étirement des ischio-jambiers',
    family: 'étirement',
    durationSeconds: 150,
    steps: [
      'Assise au bord de la chaise, tendez une jambe devant vous, talon au sol.',
      'Gardez le dos droit et penchez le buste depuis les hanches.',
      'Sentez l’étirement à l’arrière de la cuisse, sans douleur.',
      'Tenez 20 à 30 secondes, puis changez de jambe.',
    ],
    repetitions: '2 × 30 secondes par jambe',
    safety: 'Ne rondissez pas le bas du dos ; arrêtez si une douleur descend dans la jambe.',
    alt: 'Femme assise au bord d’une chaise, une jambe tendue et le buste incliné vers l’avant.',
  },
  {
    id: 'hip-flexor',
    name: 'Étirement des fléchisseurs de la hanche',
    family: 'étirement',
    durationSeconds: 150,
    steps: [
      'Debout, avancez un pied et reculez l’autre d’un grand pas.',
      'Fléchissez légèrement la jambe avant, bassin rentré.',
      'Poussez doucement la hanche arrière vers l’avant.',
      'Tenez 20 à 30 secondes, puis changez de côté.',
    ],
    repetitions: '2 × 30 secondes par côté',
    safety: 'Gardez le bassin rétroversé plutôt que de creuser les lombaires.',
    alt: 'Silhouette en fente avant, bassin poussé vers l’avant, bras le long du corps.',
  },
  {
    id: 'chair-squats',
    name: 'Flexions assistées avec la chaise',
    family: 'renforcement',
    durationSeconds: 150,
    steps: [
      'Placez-vous debout devant votre chaise, pieds écartés de la largeur des hanches.',
      'Descendez lentement comme pour vous asseoir, genoux dans l’axe des pieds.',
      'Effleurez l’assise sans vous poser complètement.',
      'Remontez en poussant dans les talons. 10 répétitions.',
    ],
    repetitions: '2 séries de 10',
    safety: 'Chaise bloquée contre un mur, sans roulettes libres.',
    alt: 'Silhouette en flexion au-dessus d’une chaise, bras tendus vers l’avant.',
  },
  {
    id: 'seated-leg-extension',
    name: 'Extension des jambes assise',
    family: 'renforcement',
    durationSeconds: 120,
    steps: [
      'Assise au fond de la chaise, dos soutenu.',
      'Tendez une jambe à l’horizontale, orteils vers vous.',
      'Tenez 3 secondes, contractez la cuisse, puis reposez le pied.',
      'Alternez, 12 fois par jambe.',
    ],
    repetitions: '12 répétitions par jambe',
    safety: 'Mouvement contrôlé : pas d’à-coup au niveau du genou.',
    alt: 'Femme assise avec une jambe tendue à l’horizontale.',
  },
  {
    id: 'back-hip-stretch',
    name: 'Étirement du dos et des hanches',
    family: 'étirement',
    durationSeconds: 150,
    steps: [
      'Assise, posez la cheville droite sur le genou gauche.',
      'Gardez le dos long et penchez-vous doucement vers l’avant.',
      'Respirez trois fois profondément.',
      'Tenez 30 secondes, puis changez de côté.',
    ],
    repetitions: '30 secondes par côté',
    safety: 'Si la hanche tire fort, réduisez l’inclinaison du buste.',
    alt: 'Femme assise en position figure 4, cheville posée sur le genou opposé.',
  },
  {
    id: 'posture-reset',
    name: 'Correction de la posture assise',
    family: 'posture',
    durationSeconds: 90,
    steps: [
      'Reculez les fesses au fond du siège, pieds à plat au sol.',
      'Grandissez la nuque comme si un fil tirait le sommet du crâne.',
      'Rapprochez légèrement les omoplates, épaules basses.',
      'Réglez l’écran à hauteur des yeux et gardez la position 5 respirations.',
    ],
    repetitions: '5 respirations lentes',
    safety: 'Cherchez une position tenable, pas une posture rigide.',
    alt: 'Profil d’une femme assise le dos droit devant un écran à hauteur des yeux.',
  },
];

export function getMovement(id: string): MovementDefinition | undefined {
  return MOVEMENTS.find((movement) => movement.id === id);
}

/** Suggestion tournante pour éviter de refaire le même mouvement toute la journée. */
export function suggestMovement(index: number, exclude?: string): MovementDefinition {
  const pool = exclude ? MOVEMENTS.filter((m) => m.id !== exclude) : MOVEMENTS;
  const safeIndex = ((index % pool.length) + pool.length) % pool.length;
  return pool[safeIndex] ?? MOVEMENTS[0];
}
