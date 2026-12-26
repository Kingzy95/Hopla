# Hopla : courses à Brazzaville et Pointe-Noire

Application de transport : un passager commande, le chauffeur le plus proche reçoit l'offre, la course est suivie en direct. Prototype local, en français et en francs CFA.

## Démarrer

Il faut [Docker Desktop](https://www.docker.com/products/docker-desktop/) ouvert et Node 24.

```bash
npm install
npm run demarrer
```

Au premier lancement, les cartes sont téléchargées et préparées : plusieurs minutes.

| Page             | Adresse                         |
| ---------------- | ------------------------------- |
| Passager         | http://localhost:8080           |
| Chauffeur        | http://localhost:8080/chauffeur |
| Schéma en direct | http://localhost:8080/schema    |

## Voir l'app sur un téléphone

À faire une seule fois : créer un compte gratuit sur [expo.dev](https://expo.dev/signup), installer Expo Go sur le téléphone et s'y connecter avec ce compte, puis sur l'ordinateur :

```bash
cd mobile && npm install && npx expo login
```

Ensuite, à chaque fois : téléphone et ordinateur sur le même Wi-Fi, système démarré, puis :

```bash
npm run telephone
```

Scanner le QR code affiché (iPhone : appareil photo ; Android : Expo Go). Tant que cette commande tourne, les appareils du même Wi-Fi peuvent joindre Hopla : ne pas l'utiliser sur un Wi-Fi public. `Ctrl+C` referme tout.

## Organisation

```text
mobile/                l'app iPhone et Android (Expo, React Native)
├── src/app/           les écrans et leurs adresses
├── src/passager/      tout ce qui est propre au passager
├── src/chauffeur/     tout ce qui est propre au chauffeur
├── src/commun/        partagé : couleurs, composants, connexion, carte, appels réseau
└── assets/            icône et image de démarrage

front/                 les pages web
├── passager/          application du passager
├── chauffeur/         application du chauffeur
├── schema/            page des 18 étapes en direct
├── carte/             carte affichée dans l'app mobile
└── commun/            partagé : styles, carte, appels réseau, polices

back/                  un dossier par service
├── entree/            seule adresse publique, répartit entre les passerelles
├── passerelle/        identité, droits, aiguillage
├── comptes/           inscription, connexion, dossiers des chauffeurs
├── ws-passager/       suivi en direct du passager
├── courses/           prix, commandes, états d'une course, solde
├── messages/          messages entre passager et chauffeur
├── attribution/       recherche du chauffeur et verrous
├── notifications/     envoi des offres aux chauffeurs
├── cartographie/      lieux et itinéraires
├── robots/            chauffeurs fictifs, pour les essais
└── commun/            partagé : tarifs, villes, réglages, sécurité

tests/                 tests du système complet
outils/                scripts : démarrer, arrêter, tester, préparer les cartes
docs/                  architecture et première maquette
donnees/               cartes générées, jamais modifiées à la main
```

Dans `front/passager` et `front/chauffeur`, les fichiers portent les mêmes noms :

| Fichier        | Rôle                               |
| -------------- | ---------------------------------- |
| `index.html`   | page vide qui charge l'application |
| `app.js`       | démarrage                          |
| `ecrans.js`    | HTML et textes de chaque écran     |
| `etat.js`      | données affichées                  |
| `actions.js`   | ce que fait chaque bouton          |
| `affichage.js` | changement d'écran et carte        |
| `course.js`    | événements et ordres d'une course  |

Dans chaque service du `back/`, `index.ts` est le point de départ.

## Où modifier quoi

| Je veux changer                                        | Fichier                                            |
| ------------------------------------------------------ | -------------------------------------------------- |
| Les couleurs et la police de l'app                     | `mobile/src/commun/theme.ts`                       |
| Les boutons et les champs de l'app                     | `mobile/src/commun/composants.tsx`                 |
| Un écran ou un texte de l'app                          | `mobile/src/passager/`, `mobile/src/chauffeur/`    |
| Les couleurs des pages web                             | `front/commun/styles/couleurs.css`                 |
| Les boutons et les champs des pages web                | `front/commun/styles/composants.css`               |
| Une page web du passager                               | `front/passager/ecrans.js`                         |
| Une page web du chauffeur                              | `front/chauffeur/ecrans.js`                        |
| L'aspect de la carte, le zoom où les noms apparaissent | `front/commun/js/carte/style.js`                   |
| Le tri des rues et des lieux affichés                  | `outils/cartes/`                                   |
| Les tarifs et la commission                            | `back/commun/tarifs.ts`                            |
| Le rayon de recherche, la durée d'une offre            | `back/commun/reglages.ts`                          |
| Les villes                                             | `back/commun/villes.ts`                            |
| Les tables de la base                                  | `schema.sql` dans `comptes`, `courses`, `messages` |

Un changement dans `mobile/` se voit tout de suite sur le téléphone. Un changement dans `front/` se voit en rechargeant la page. Après un changement dans `back/`, relancer `npm run demarrer`.

## Commandes

| Commande                | Effet                                                       |
| ----------------------- | ----------------------------------------------------------- |
| `npm run demarrer`      | lance ou met à jour tout le système                         |
| `npm run telephone`     | ouvre l'app sur un téléphone du même Wi-Fi                  |
| `npm run comptes`       | liste les dossiers des chauffeurs, les valide ou les bloque |
| `npm run arreter`       | arrête tout, les données restent                            |
| `npm run journaux`      | affiche les messages des services                           |
| `npm run ranger`        | met le code au format commun                                |
| `npm run verifier`      | contrôle types, erreurs et format                           |
| `npm run tester`        | lance les tests                                             |
| `npm run tester:pannes` | idem, et coupe de vrais services                            |

Avant de partager une modification : `npm run ranger`, `npm run verifier`, `npm run tester`. Pour l'app : `npm run verifier` dans `mobile/`.

Les chauffeurs fictifs répondent aux commandes. Pour qu'un vrai téléphone joue le chauffeur, les arrêter : `docker compose --profile demo stop robots`. `npm run demarrer` les remet.

## Mettre les cartes à jour

Pour récupérer les rues et les lieux ajoutés sur [OpenStreetMap](https://www.openstreetmap.org), supprimer `donnees/congo.osm.pbf`, puis :

```bash
sh outils/cartes/preparer.sh && docker compose restart osrm cartographie
```

## Règles de l'équipe

- Un service n'importe jamais le code d'un autre service, seulement `back/commun/`. Entre eux, ils passent par le réseau.
- Un service n'écrit que dans ses propres tables. Il peut lire celles des autres.
- Dans `mobile/src/`, `passager/` et `chauffeur/` ne s'importent jamais l'un l'autre, seulement `commun/`.
- Une application n'importe jamais le code d'une autre, seulement `front/commun/`.
- Ce qui sert à un seul endroit reste à cet endroit ; `commun/` est réservé à ce qui est vraiment partagé.
- `.env` contient un mot de passe : ne jamais le partager. Chacun a le sien, créé au premier lancement.

## Encore simulé

Code SMS affiché à l'écran, paiements, recharges et retraits MTN et Airtel, notifications reçues seulement si l'application du chauffeur est ouverte. Les photos du dossier d'un chauffeur restent sur son téléphone : le serveur sait seulement qu'elles ont été prises. Voir [docs/architecture.md](docs/architecture.md).

Cartes : © contributeurs OpenStreetMap, licence ODbL.
# Hopla
