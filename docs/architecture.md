# Architecture

Les composants et les 18 étapes suivent le schéma de départ. Trois services s'ajoutent à côté, sans changer une seule étape.

| Boîte du schéma             | Ici                                                 |
| --------------------------- | --------------------------------------------------- |
| Gateway                     | `back/passerelle/`, 2 instances                     |
| Rider WebSocket Service     | `back/ws-passager/`, 2 instances                    |
| Kafka                       | Apache Kafka 3.9, sujet `evenements-courses`        |
| Ride Service                | `back/courses/`, 2 instances                        |
| Third Party Mapping Service | `back/cartographie/` et OSRM, données OpenStreetMap |
| Database                    | PostgreSQL 17, un `schema.sql` par service          |
| Driver Assignment Queue     | RabbitMQ, file `attribution`                        |
| Driver Assignment Service   | `back/attribution/`, 2 instances                    |
| Driver Location Cache       | Redis, instance `cache-positions`                   |
| Distributed Lock            | Redis, instance `verrous`                           |
| Notification Service        | `back/notifications/`, 2 instances                  |

| Ajouté à côté du schéma | Rôle                                                                             |
| ----------------------- | -------------------------------------------------------------------------------- |
| `back/entree/`          | Caddy : seule adresse publique, répartit les demandes entre les deux passerelles |
| `back/comptes/`         | inscription, connexion et dossiers des chauffeurs, 2 instances                   |
| `back/messages/`        | messages entre passager et chauffeur, 2 instances                                |

## Les 18 étapes

```mermaid
flowchart LR
  P([Passager]) -- 1 --> G[Passerelle]
  G -- 2 --> W[WebSocket passager]
  W <-- 3 --> K[(Kafka)]
  G -- "4, 7, 16" --> C[Courses]
  C -- 5 --> M[Cartographie]
  C -- "6, 8, 17" --> B[(Base)]
  C -- 9 --> F[/File d'attribution/]
  F -- 10 --> A[Attribution]
  A -- 11 --> L[(Positions)]
  A -- 12 --> V[(Verrous)]
  A -- 13 --> N[Notifications]
  N -- 14 --> H([Chauffeur])
  H -- 15 --> G
  C -- 18 --> K
```

| Étape   | Action                                     | Code                                  |
| ------- | ------------------------------------------ | ------------------------------------- |
| 1       | Le passager contacte la passerelle         | `back/passerelle/routes/passager.ts`  |
| 2       | La passerelle relie sa connexion en direct | `back/passerelle/relais-websocket.ts` |
| 3       | Les événements sont lus dans Kafka         | `back/ws-passager/index.ts`           |
| 4, 5, 6 | Demande de prix, trajet, enregistrement    | `back/courses/routes/estimations.ts`  |
| 7, 8    | Commande et création de la course          | `back/courses/routes/passager.ts`     |
| 9       | Dépôt dans la file                         | `back/courses/file.ts`                |
| 10      | Lecture de la file                         | `back/attribution/file.ts`            |
| 11, 12  | Chauffeur proche, puis verrou              | `back/attribution/recherche.ts`       |
| 13      | Demande d'envoi de l'offre                 | `back/attribution/notifier.ts`        |
| 14      | Envoi au téléphone                         | `back/notifications/index.ts`         |
| 15      | Réponse du chauffeur                       | `back/passerelle/routes/chauffeur.ts` |
| 16, 17  | Réponse transmise et enregistrée           | `back/courses/routes/chauffeur.ts`    |
| 18      | Événement publié                           | `back/courses/evenements.ts`          |

La recherche de lieux va directement de la passerelle à la cartographie.

Le schéma ne dit pas comment les positions arrivent dans le cache. Ici : téléphone, passerelle, service d'attribution, cache.

## Si un service tombe

Vérifié par `npm run tester:pannes`, en coupant toutes les copies du service.

| Service coupé           | Ce qui marche encore                                                 | Ce qui attend                        |
| ----------------------- | -------------------------------------------------------------------- | ------------------------------------ |
| Comptes                 | commander, rouler, finir une course                                  | nouvelles connexions, dossiers       |
| Messages                | commander, rouler, finir une course                                  | les messages                         |
| Courses                 | connexion, recherche de lieux, messages, chauffeurs en ligne (5 min) | prix, commandes, étapes d'une course |
| Attribution             | commander                                                            | l'offre, qui repart au retour        |
| Une passerelle sur deux | tout                                                                 | rien                                 |

Restent uniques, donc sans relais en cas de panne : l'entrée, la base, Kafka, RabbitMQ, les deux Redis, la cartographie et OSRM.

## Qui écrit quoi dans la base

La base est commune. Chaque service crée ses tables et n'écrit que dans les siennes ; il peut lire les autres.

| Service  | Tables                                           |
| -------- | ------------------------------------------------ |
| Comptes  | `utilisateurs`, `pieces`                         |
| Courses  | `estimations`, `courses`, `soldes`, `mouvements` |
| Messages | `messages`                                       |

Le solde reste avec les courses : la fin d'une course et sa commission s'enregistrent ensemble ou pas du tout. Il pourra sortir avec le vrai Mobile Money. Le solde offert est versé par le service de courses quand `valide_le` est rempli par celui des comptes.

## Garanties

- Un chauffeur ou un passager n'a jamais deux courses actives : verrou, puis index unique en base.
- Une commande envoyée plusieurs fois ne crée qu'une course.
- Un code de connexion accepte 5 essais en tout et ne sert qu'une fois, quelle que soit la passerelle : compteurs dans l'instance `verrous`.
- Un chauffeur ne reçoit aucune offre avant la validation de son dossier par l'équipe.
- Une même estimation de prix ne donne qu'une course.
- Une offre sans réponse expire, puis part au chauffeur suivant (`back/courses/relance.ts`).

## Avant un vrai lancement

- Activer HTTPS dans `back/entree/Caddyfile`, avec le nom de domaine.
- Couper `MODE_DEMO` et brancher un opérateur SMS.
- Brancher MTN MoMo et Airtel Money : aucun opérateur n'est contacté aujourd'hui.
- Ajouter de vraies notifications, reçues même application fermée.
- Prévoir plusieurs exemplaires et des sauvegardes pour Kafka, PostgreSQL, Redis et RabbitMQ.
- Faire vérifier les tarifs et la commission sur le terrain (`back/commun/tarifs.ts`).
- Envoyer et garder les photos des dossiers des chauffeurs dans un espace protégé : aujourd'hui, elles restent sur leur téléphone.
- Faire confirmer les numéros d'urgence (117 et 118) par les autorités.
