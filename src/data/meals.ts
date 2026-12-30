import type { MealSlot } from '@/types';

export interface MealSuggestion {
  id: string;
  slot: MealSlot;
  name: string;
  foods: string[];
  why: string;
}

/**
 * Suggestions volontairement simples et équilibrées, sans objectif calorique :
 * l'application ne connaît ni le poids cible, ni l'état de santé de l'utilisatrice.
 */
export const MEAL_SUGGESTIONS: MealSuggestion[] = [
  {
    id: 'lunch-bowl',
    slot: 'lunch',
    name: 'Bol complet quinoa et légumes rôtis',
    foods: ['Quinoa', 'Courgette', 'Poivron', 'Pois chiches', 'Feta'],
    why: 'Féculent complet, légumes et protéines dans la même assiette : la satiété tient jusqu’au soir.',
  },
  {
    id: 'lunch-poulet',
    slot: 'lunch',
    name: 'Poulet citron, haricots verts et riz',
    foods: ['Blanc de poulet', 'Haricots verts', 'Riz basmati', 'Huile d’olive'],
    why: 'Classique facile à préparer la veille et à réchauffer au bureau.',
  },
  {
    id: 'lunch-soupe',
    slot: 'lunch',
    name: 'Soupe de lentilles corail et pain complet',
    foods: ['Lentilles corail', 'Carotte', 'Cumin', 'Pain complet'],
    why: 'Légumineuses riches en fibres, agréables quand on a peu d’appétit à midi.',
  },
  {
    id: 'snack-yaourt',
    slot: 'snack',
    name: 'Yaourt nature, fruit et amandes',
    foods: ['Yaourt nature', 'Pomme', 'Amandes'],
    why: 'Collation courte qui évite le grignotage de fin d’après-midi.',
  },
  {
    id: 'snack-houmous',
    slot: 'snack',
    name: 'Houmous et bâtonnets de légumes',
    foods: ['Houmous', 'Carotte', 'Concombre'],
    why: 'Croquant et rassasiant, se prépare en deux minutes.',
  },
  {
    id: 'dinner-saumon',
    slot: 'dinner',
    name: 'Saumon, patate douce et épinards',
    foods: ['Saumon', 'Patate douce', 'Épinards'],
    why: 'Repas du soir complet, à terminer avant la fermeture de la fenêtre alimentaire.',
  },
  {
    id: 'dinner-omelette',
    slot: 'dinner',
    name: 'Omelette aux champignons et salade verte',
    foods: ['Œufs', 'Champignons', 'Roquette', 'Vinaigrette légère'],
    why: 'Prêt en dix minutes les soirs où l’énergie manque.',
  },
  {
    id: 'dinner-legumes',
    slot: 'dinner',
    name: 'Poêlée de légumes et boulgour aux herbes',
    foods: ['Boulgour', 'Brocoli', 'Tomates cerises', 'Persil'],
    why: 'Option végétarienne légère, agréable avant une nuit de jeûne.',
  },
];

export const SLOT_LABEL: Record<MealSlot, string> = {
  lunch: 'Déjeuner',
  snack: 'Collation',
  dinner: 'Dîner',
};

/** Répartition indicative d'une assiette équilibrée. */
export const PLATE_PARTS = [
  { id: 'vegetables', label: 'Légumes', share: 0.5, color: '#8FB79B' },
  { id: 'protein', label: 'Protéines', share: 0.25, color: '#DA8F98' },
  { id: 'carbs', label: 'Féculents', share: 0.25, color: '#F2B98F' },
] as const;
