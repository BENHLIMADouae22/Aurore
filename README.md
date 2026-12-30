# Aurore — ma journée sereine

Application personnelle de gestion d'une journée de travail sédentaire : sessions de
concentration, micro-pauses actives, hydratation répartie sur la journée, jeûne
intermittent 16/8 et suivi des progrès. Tout fonctionne en local, sans inscription et
sans serveur.

---

## Démarrage rapide

```bash
npm install     # installe les dépendances
npm run dev     # démarre le serveur de développement sur http://localhost:5173
```

Autres commandes :

```bash
npm run build       # vérification TypeScript puis build de production dans dist/
npm run preview     # sert le build de production sur http://localhost:4173
npm test            # lance la suite de tests (Vitest)
npm run test:watch  # tests en mode surveillance
npm run typecheck   # TypeScript seul
```

Prérequis : Node.js 18 ou plus récent.

---

## Ce que fait l'application

| Page | Rôle |
| --- | --- |
| Tableau de bord | Compagnon 3D, activité en cours, prochaine action avec compte à rebours, minuteur, anneaux eau et jeûne, progression du jour, chronologie, actions rapides |
| Planning | Détail présence / déjeuner / temps de travail réel, chronologie complète avec Terminé, Reporter, Ignorer |
| Concentration | Minuteur 50/10 (ou 25/5, 45/10, libre), tâches priorisées reliées aux sessions |
| Hydratation | Objectif 1,5 L, six prises programmées, ajout rapide, report intelligent, journal, animation de réussite |
| Mouvements | Neuf mouvements illustrés avec étapes, durée, consigne de sécurité et compte à rebours |
| Jeûne et repas | Anneau de progression 16/8, démarrage manuel, historique, planification des repas, assiette équilibrée, suivi du poids facultatif |
| Statistiques | Résumé du jour et graphiques sur sept jours (eau, concentration, mouvements, jeûne) |
| Paramètres | Horaires, cycles, hydratation, mouvements, jeûne, notifications, sons, thème, langue, données |
| Onboarding | Cinq étapes de configuration au premier lancement |

### Le compagnon 3D

À chaque rappel (pause, eau, mouvement, déjeuner, fin de journée), un personnage 3D surgit
en bas de l'écran, mime l'action et propose « C'est fait », « Dans 5 min » ou « Passer ».
Il est construit en code avec Three.js, chargé à la demande, sans modèle à télécharger.

- **Fenêtre flottante** : « Garder le compagnon à l'écran » l'affiche par-dessus vos autres
  applications (Chrome ou Edge sur ordinateur, API Document Picture-in-Picture).
- **Voix** : lecture des messages à voix haute, désactivée par défaut.
- **Sobriété** : « Réduire les animations » le fige ; il peut être entièrement désactivé.

Valeurs par défaut : journée 09:00–15:30 (6 h 30 de présence), déjeuner 12:00–13:00,
5 h 30 de travail réel, 1,5 L d'eau réparti en six prises (09:15, 10:15, 11:15, 13:15,
14:15, 15:15), fenêtre alimentaire 12:00–20:00 et jeûne de 16 heures. Tout est
modifiable dans les paramètres.

---

## Architecture

```
aurore/
├── index.html
├── package.json · tsconfig.json · vite.config.ts · tailwind.config.js · postcss.config.js
├── vitest.setup.ts
├── public/
│   ├── manifest.webmanifest        # manifeste PWA
│   ├── sw.js                       # service worker (cache + actions de notification)
│   └── icons/                      # icônes 192, 512, maskable, apple-touch
└── src/
    ├── main.tsx · App.tsx · index.css · pwa.ts
    ├── types/index.ts              # modèle de données typé
    ├── config/defaults.ts          # réglages par défaut, profils de concentration
    ├── i18n/                       # dictionnaire français + fonction de traduction
    ├── lib/                        # logique métier pure et testable
    │   ├── time.ts                 # conversions HH:MM, durées, dates
    │   ├── schedule.ts             # blocs, chronologie, progression du jour
    │   ├── hydration.ts            # répartition et rattrapage des prises d'eau
    │   ├── fasting.ts              # fenêtres et état du jeûne
    │   ├── focus.ts                # minuteur et restauration d'état
    │   ├── dayActions.ts           # effets de Terminé, Reporter, Ignorer, Annuler
    │   ├── companion.ts            # répliques et file de messages du compagnon
    │   ├── notifications.ts        # permissions, notifications système, vibration
    │   ├── sound.ts                # sons synthétisés par type d'alarme
    │   ├── format.ts · id.ts
    ├── storage/                    # couche de stockage abstraite
    │   ├── types.ts                # interface StorageAdapter
    │   ├── indexeddb.ts            # implémentation locale
    │   ├── memory.ts               # repli (tests, navigation privée)
    │   └── repository.ts           # dépôt typé, export, réinitialisation
    ├── state/
    │   ├── AppStore.tsx            # état global, persistance, actions
    │   ├── useScheduler.ts         # moteur d'alarmes
    │   └── useNow.ts · useTheme.ts · useMediaQuery.ts
    ├── data/                       # mouvements, repas, données de démonstration
    ├── components/                 # ui/, layout/, dashboard/, movements/, companion/ (3D)
    ├── pages/                      # les neuf écrans
    └── __tests__/                  # suite Vitest
```

Trois principes structurent le code :

1. **La logique métier ne connaît pas React.** Les fonctions de `src/lib` sont pures :
   elles prennent des réglages et une heure, elles renvoient un résultat. C'est ce qui
   rend les tests simples et le comportement prévisible.
2. **Le minuteur stocke des horodatages, pas un décompte.** Un rafraîchissement, une
   fermeture d'onglet ou une mise en veille ne perdent rien : l'état est recalculé à
   partir de `startedAt` et de la durée.
3. **Le stockage passe par une interface.** `StorageAdapter` a deux implémentations
   locales. Ajouter Supabase plus tard consiste à écrire une troisième implémentation
   et à l'enregistrer via `setStorageAdapter` — aucun composant ne change.

---

## Installer la PWA

L'application est installable après un build de production.

```bash
npm run build
npm run preview   # http://localhost:4173
```

- **Chrome / Edge (ordinateur)** : icône d'installation dans la barre d'adresse, ou
  menu ⋮ → « Installer Aurore ».
- **Android** : menu du navigateur → « Ajouter à l'écran d'accueil ».
- **iPhone / iPad** : Safari → Partager → « Sur l'écran d'accueil ». Les notifications
  système exigent d'ouvrir ensuite l'application installée, pas l'onglet Safari.

En développement (`npm run dev`) le service worker est également enregistré, ce qui
permet de tester les notifications avec boutons d'action.

### Ce que font vraiment les notifications

Aurore utilise la Web Notification API et le service worker. Les rappels se déclenchent
à l'heure prévue **tant que l'application est ouverte**, y compris dans un onglet en
arrière-plan ou en application installée réduite. Les boutons Terminé, Reporter 5 min et
Ignorer apparaissent directement dans la notification là où le navigateur les gère.

Aucun navigateur ne garantit le déclenchement d'une alarme lorsque l'application est
**entièrement fermée** : l'application ne le promet donc pas. Dans ce cas, les actions
manquées sont visibles au retour, et l'état des permissions est affiché en clair dans
les paramètres. Si les notifications système sont refusées ou indisponibles, les mêmes
rappels passent par le compagnon (ou une bannière s'il est désactivé), avec les mêmes boutons.

---

## Tests

```bash
npm test
```

91 tests couvrent notamment :

| Sujet | Fichier |
| --- | --- |
| Calcul 09:00–15:30, exclusion du déjeuner, reprise à 13:00 | `schedule.test.ts` |
| Distribution des 1,5 L, report intelligent, objectifs personnalisés | `hydration.test.ts` |
| Jeûne 20:00 → 12:00, passage de minuit, jours respectés | `fasting.test.ts` |
| Session → pause, pause longue, restauration après actualisation ou veille | `focus.test.ts` |
| Report d'une notification et réordonnancement de la file | `notifications.test.ts` |
| Persistance IndexedDB et mémoire, migration des réglages | `storage.test.ts` |
| Affichage responsive, navigation, lien d'évitement | `responsive.test.tsx` |
| Effets des actions du jour, reports, annulations, jeûne sur minuit | `dayActions.test.ts` |
| Répliques et file du compagnon | `companion.test.ts` |
| Non-régression : tableau de bord, minuteur, saisies | `regressions.test.tsx` |
| Rendu et interactions des neuf pages | `pages.test.tsx` |

---

## Pistes d'évolution

- Import d'une sauvegarde JSON (l'export existe déjà).
- Mouvements guidés en 3D : le compagnon exécute chacun des neuf exercices.
- Séries et objectifs hebdomadaires, avec un bilan de fin de semaine.
- Jours travaillés et horaires différents selon le jour.
- Personnalisation du compagnon : tenue, coiffure, prénom.
- Synchronisation entre appareils, par une nouvelle implémentation de `StorageAdapter`.

---

## Déploiement

Le build produit un site statique dans `dist/`, avec des chemins relatifs
(`base: './'`) et un routage par ancre : il fonctionne à la racine d'un domaine comme
dans un sous-dossier, sans configuration de réécriture.

**Netlify**

```bash
npm run build
npx netlify deploy --prod --dir=dist
```

**Vercel**

```bash
npm run build
npx vercel deploy --prod dist
```

**GitHub Pages**

```bash
npm run build
npx gh-pages -d dist
```

**Serveur classique** : copiez le contenu de `dist/` dans le répertoire servi. Servez le
site en HTTPS — le service worker et les notifications l'exigent (sauf sur
`localhost`).

---

## Données et vie privée

Tout est enregistré dans IndexedDB, sur l'appareil. Aucun compte, aucun envoi réseau.
Les paramètres proposent un export JSON complet et un effacement total. Au premier
lancement, six journées de démonstration sont créées pour que les statistiques soient
lisibles : l'effacement des données les retire définitivement.

---

## Avertissement

Les mouvements, les suggestions de repas et le module de jeûne sont des conseils
généraux de bien-être. Ils ne constituent pas un avis médical, ne remplacent pas une
consultation et ne proposent ni régime restrictif ni objectif calorique. Arrêtez tout
mouvement provoquant une douleur inhabituelle et parlez-en à un professionnel de santé.
