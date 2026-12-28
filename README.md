<div align="center">
<img height="130px" width="130px" src="./src/assets/images/Logo.png">
</div>

# PICK ME, une application web de rencontre

[![CI](https://github.com/Brice150/PICKME/actions/workflows/ci.yml/badge.svg)](https://github.com/Brice150/PICKME/actions/workflows/ci.yml)
![Angular](https://img.shields.io/badge/Angular-21-dd0031)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.1-6db33f)
![Java](https://img.shields.io/badge/Java-21-007396)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-336791)

Application de rencontre complète : sélection de profils par distance et affinité,
messagerie entre profils ayant matché, notifications et back office d'administration.

Frontend : Angular 21 (composants standalone, signaux, routes lazy, prérendu) et
[Socle-UI](https://www.npmjs.com/package/@brice150/socle-ui)
<br>
Backend : Spring Boot 4 / Java 21 / PostgreSQL (API REST, Spring Security, JPA)

<details>
  <summary>Features</summary>

### 🌐 Pages publiques

- Accueil, pages de présentation et nouveautés, prérendues au build
- Démo jouable sans compte : profils fictifs, swipe et conversation, sans aucun appel au serveur

### 🔐 Connexion

- Inscription en trois étapes, connexion, visite guidée après inscription

### 💘 Sélection

- Cartes à faire glisser (ou boutons, ou flèches du clavier), photos parcourues d’un toucher
- Indication des profils qui vous ont déjà liké, écran de match

### 💬 Matchs

- Nouveaux matchs mis en avant, conversations avec aperçu et recherche
- Envoi, modification et suppression de messages, mise à jour en direct

### 👤 Profil

- Grille de six photos, jauge de complétion, mode de vie enregistré d’un clic

### 🔔 Notifications et 🛠️ administration

- Panneau de notifications, back office réservé aux administrateurs
- Thème clair ou sombre selon l’appareil

</details>

<details>
  <summary>Installation locale</summary>

### Cloner le projet

```bash
  git clone https://github.com/Brice150/PICKME.git
```

Il faut Node 22, Java 21 et Docker.

### Installer les dépendances

```bash
  npm install
```

### Lancer l'application

```bash
  ng serve -o
```

### Lancer les tests du front

```bash
  ng test
```

### Lancer les parcours end to end

L'API est bouchonnée au niveau réseau : ni back ni base de données nécessaires.

```bash
  npx playwright install chromium
  npm run e2e
```

### Lancer la base de données

Rien à installer ni à configurer : le conteneur démarre avec les identifiants
attendus par le profil `dev`, et Flyway crée le schéma au premier lancement du back.

```bash
  docker compose up -d
```

### Lancer le back (Java 21)

```bash
  cd backend && ./mvnw spring-boot:run
```

### Lancer les tests du back

```bash
  cd backend && ./mvnw verify
```

</details>

<details>
  <summary>Mise en ligne</summary>

### La vitrine (Firebase Hosting)

La version en ligne ne contient que les pages publiques : inscription et connexion sont
fermées (`accountsEnabled: false` dans `environment.prod.ts`), et la page de connexion
l’explique. En local (`npm start`), elles sont ouvertes par `accountsEnabled: true` dans
`environment.ts` ; le passer à `false` montre le site tel qu’en ligne. Le build prérend les pages
listées dans `prerender-routes.txt`, aucun serveur n’est nécessaire.

```bash
  npm run build
  npx firebase-tools deploy --only hosting
```

Le projet Firebase est `pick-me-site` (`.firebaserc`). Pour le déploiement automatique à
chaque push sur `main` (`deploy.yml`), ajouter au dépôt le secret `FIREBASE_SERVICE_ACCOUNT_PICK_ME_SITE` (ou `FIREBASE_SERVICE_ACCOUNT`)
(clé JSON d’un compte de service autorisé à déployer l’hébergement).

### L’API, si elle est hébergée un jour

- `PICTURES_DIR` est obligatoire et doit pointer vers un stockage persistant : un disque
  éphémère perdrait les photos à chaque redémarrage
- Les photos encore en base sont écrites sur ce stockage au démarrage ; la colonne
  `content` est conservée et peut être vidée une fois les fichiers vérifiés

</details>

<details>
  <summary>Qualité et tests</summary>

### Architecture

Le schéma est géré par Flyway (`backend/src/main/resources/db/migration`) et Hibernate se contente
de le valider au démarrage. Le back est découpé en couches, chacune avec une seule responsabilité :

| Couche       | Rôle                                                                     |
| ------------ | ------------------------------------------------------------------------ |
| `controller` | Traduction HTTP : codes de retour, validation du payload, rien de métier |
| `service`    | Règles métier, derrière une interface par service                        |
| `repository` | Accès aux données via Spring Data JPA                                    |
| `model/dto`  | Vues exposées au client, distinctes des entités JPA                      |
| `security`   | Chaîne de filtres, CORS, chiffrement, limitation des tentatives de login |

Les notifications sont poussées par SSE (`GET /notification/stream`) plutôt que
demandées toutes les dix secondes : le serveur signale qu'un changement a eu
lieu, le navigateur relit ce qui le concerne par les endpoints habituels. Rien
ne transite sur le flux lui-même.

Les entités ne sortent jamais telles quelles : `UserDTO` expose la vue complète du
compte connecté, `UserDTOMapperRestricted` la vue réduite d'un autre profil, sans
mot de passe, rôle ni statistiques.

Le front tourne sans zone.js (`provideZonelessChangeDetection`) et chaque composant
est en `OnPush`. L'état affiché tient donc dans des signaux, et ce qui s'en déduit
(le compteur de notifications, la liste filtrée des conversations) dans des `computed` : une réponse HTTP redessine l'écran
parce qu'elle publie une nouvelle valeur, pas parce qu'un patch global a vu passer
une tâche. Les collections sont republiées plutôt que modifiées sur place, sans
quoi le signal n'aurait rien à signaler.

### Stratégie de test

| Niveau                        | Outils                           | Ce qui est vérifié                                            |
| ----------------------------- | -------------------------------- | ------------------------------------------------------------- |
| Services back                 | JUnit 5 + Mockito                | Chaque règle métier et chaque branche, dépendances mockées    |
| Contrôleurs back              | `@WebMvcTest` + MockMvc          | Codes HTTP, sérialisation, validation, gestion des erreurs    |
| Règles de sécurité            | `@SpringBootTest`                | 401 anonyme, 403 hors rôle, endpoints publics, préflight CORS |
| Services, guards, pipes front | Vitest + `HttpTestingController` | Requêtes émises, redirections, transformations                |
| Composants front              | Vitest + `TestBed`               | Rendu, entrées et sorties, logique de chaque écran            |
| Requêtes back                 | `@DataJpaTest` + Flyway          | Chaque `@Query`, sur le schéma réel migré                     |
| Parcours utilisateur          | Playwright                       | Les écrans et la démo, dans un vrai navigateur                |

### Couverture

Les deux commandes ci-dessous échouent quand la couverture baisse. Côté back, JaCoCo exige
100 % des instructions **et** des branches sur `service.impl`, `controller` et
`exception`, classe par classe. Côté front, Vitest exige 98 % des instructions,
des lignes et des fonctions, et 96 % des branches, que le compteur v8 découpe
plus finement qu’istanbul ne le faisait sous Karma.

```bash
  cd backend && ./mvnw verify   # rapport dans backend/target/site/jacoco
  npm run test:ci               # rapport dans coverage/pickme
```

### Intégration continue

Les vérifications ne tournent que sur les pull requests prêtes (pas les brouillons) :

- **Frontend** : formatage Prettier, ESLint et build. Les tests Vitest et les parcours
  Playwright se lancent en local, ou à la main depuis l’onglet Actions
- **Backend** : seulement si `backend/` change, suite de tests complète et contrôle de
  couverture

La mise en ligne (`deploy.yml`) ne part que de `main`. Un nouveau push sur une branche
annule le run de vérification encore en cours.

Dependabot surveille les dépendances npm, Maven et GitHub Actions, groupées par
famille pour qu'une mise à jour donne une pull request à relire plutôt qu'une par
librairie. Les majors d'Angular et de Spring Boot en sont exclus : ils se migrent
avec `ng update` et les notes de version, pas en fusionnant un bot.

</details>

<details>
  <summary>APIs</summary>

  <br>

  <details>
  <summary>Connexion</summary>

### Inscription

```http
  POST /registration
```

### Connexion

```http
  GET /login
```

### Déconnexion

```http
  GET /logout
```

  </details>

  <details>
  <summary>Admin</summary>

### Récupérer les statistiques admin

```http
  GET /admin/stats
```

### Récupérer tous les utilisateurs

```http
  POST /admin/user/all/${page}
```

### Récupérer tous les comptes supprimés

```http
  POST /admin/deleted-account/all/${page}
```

### Supprimer un utilisateur

```http
  DELETE /admin/${userId}
```

  </details>

  <details>
  <summary>User</summary>

### Récupérer les utilisateurs sélectionnés

```http
  GET /user/all/${page}
```

### Récupérer l’utilisateur connecté

```http
  GET /user
```

### Mettre à jour l’utilisateur

```http
  PUT /user
```

### Supprimer l’utilisateur connecté

```http
  DELETE /user
```

  </details>

  <details>
  <summary>Message</summary>

### Ajouter un message

```http
  POST /message
```

### Modifier un message

```http
  PUT /message
```

### Lire la conversation avec un profil

```http
  GET /message/${userId}
```

### Supprimer un message

```http
  DELETE /message/${messageId}
```

  </details>

  <details>
  <summary>Like</summary>

### Ajouter un like

```http
  POST /like/${userId}
```

  </details>

  <details>
  <summary>Dislike</summary>

### Ajouter un dislike

```http
  POST /dislike/${userId}
```

  </details>

  <details>
  <summary>Picture</summary>

### Ajouter une photo (multipart, champ `file`)

```http
  POST /picture
```

### Lire une photo

```http
  GET /picture/file/${fileName}
```

### Définir la photo principale

```http
  PUT /picture/${pictureId}
```

### Supprimer une photo

```http
  DELETE /picture/${pictureId}
```

  </details>

  <details>
  <summary>Match</summary>

### Récupérer tous les matchs utilisateur

```http
  GET /match/all
```

  </details>

  <details>
  <summary>Notification</summary>

### Écouter les changements (SSE)

```http
  GET /notification/stream
```

### Récupérer toutes les notifications utilisateur

```http
  GET /notification/all
```

### Marquer toutes les notifications comme lues

```http
  PUT /notification
```

  </details>

</details>
