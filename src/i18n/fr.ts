/**
 * Dictionnaire français. Les clés sont plates et hiérarchisées par point :
 * ajouter une langue revient à créer un fichier de même forme et à l'enregistrer
 * dans `dictionaries` (voir `src/i18n/index.ts`).
 */
export const fr = {
  'app.name': 'Aurore',
  'app.tagline': 'ma journée sereine',

  'nav.dashboard': 'Tableau de bord',
  'nav.planning': 'Planning',
  'nav.focus': 'Concentration',
  'nav.hydration': 'Hydratation',
  'nav.movements': 'Mouvements',
  'nav.fasting': 'Jeûne et repas',
  'nav.stats': 'Statistiques',
  'nav.settings': 'Paramètres',

  'action.done': 'Terminé',
  'action.snooze': 'Reporter',
  'action.snooze5': 'Reporter 5 min',
  'action.skip': 'Ignorer',
  'action.add5': 'Ajouter 5 minutes',
  'action.pause': 'Pause',
  'action.resume': 'Reprendre',
  'action.start': 'Commencer',
  'action.stop': 'Arrêter',
  'action.reset': 'Réinitialiser',
  'action.next': 'Session suivante',
  'action.save': 'Enregistrer',
  'action.cancel': 'Annuler',
  'action.delete': 'Supprimer',
  'action.replace': 'Remplacer',
  'action.close': 'Fermer',
  'action.continue': 'Continuer',
  'action.back': 'Retour',

  'status.now': 'En ce moment',
  'status.next': 'Ensuite',
  'status.free': 'Temps libre',
  'status.beforeDay': 'La journée commence bientôt',
  'status.afterDay': 'Journée terminée',
  'status.pending': 'À faire',
  'status.doneLabel': 'Fait',
  'status.skipped': 'Ignoré',
  'status.snoozed': 'Reporté',

  'dashboard.currentActivity': 'Activité en cours',
  'dashboard.nextAction': 'Prochaine action',
  'dashboard.dayProgress': 'Progression de la journée',
  'dashboard.timeline': 'Chronologie du jour',
  'dashboard.quickActions': 'Actions rapides',

  'hydration.title': 'Hydratation',
  'hydration.goal': 'Objectif du jour',
  'hydration.consumed': 'Bu',
  'hydration.remaining': 'Reste',
  'hydration.reached': 'Objectif atteint, bravo',
  'hydration.schedule': 'Prises prévues',
  'hydration.catchup': 'Nouveau rythme proposé',

  'focus.title': 'Concentration',
  'focus.tasks': 'Tâches du jour',
  'focus.profile': 'Cycle',
  'focus.session': 'Session',

  'movement.title': 'Mouvements et étirements',
  'movement.disclaimer':
    'Conseils généraux de bien-être, sans valeur médicale. Arrêtez-vous en cas de douleur inhabituelle et demandez l’avis d’un professionnel de santé.',

  'fasting.title': 'Jeûne et repas',
  'fasting.fasting': 'Jeûne en cours',
  'fasting.eating': 'Fenêtre alimentaire ouverte',
  'fasting.opensAt': 'Ouverture à',
  'fasting.closesAt': 'Fermeture à',

  'stats.title': 'Statistiques',
  'stats.week': 'Sept derniers jours',

  'settings.title': 'Paramètres',
  'settings.schedule': 'Horaires',
  'settings.cycles': 'Concentration et pauses',
  'settings.hydration': 'Hydratation',
  'settings.movements': 'Mouvements',
  'settings.fasting': 'Jeûne',
  'settings.notifications': 'Notifications et sons',
  'settings.appearance': 'Apparence',
  'settings.data': 'Données',

  'notif.blocked': 'Les notifications système sont bloquées',
  'notif.ask': 'Autoriser les notifications',
  'notif.granted': 'Notifications autorisées',
} as const;

export type TranslationKey = keyof typeof fr;
