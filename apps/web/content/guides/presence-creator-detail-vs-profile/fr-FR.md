---
title: Distinguer une page de détail d'un profil
description: Distingue /movie/42 de /user/42/posts avec le début de l'adresse et des éléments d'adresse, utilise des expressions régulières et combine des tests avec Et et Ou dans le créateur de présences Nowly (bêta).
category: creator
order: 8
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting
---

Un site a souvent des adresses qui se ressemblent : une vidéo sur `/watch/42`, un profil sur `/user/42` et la liste de ses publications sur `/user/42/posts`. Donne à chaque type de page sa propre entrée pour que Discord affiche le bon statut.

> Le créateur est en **bêta**. L'aperçu de développement de Nowly est montré en anglais avec des données simulées, pas avec une vraie connexion à Discord.

## Garder la partie qui change comme élément

Écris seulement le début fixe de l'adresse, puis prends la partie qui change comme élément de la page. Dans **Pages détectées**, ouvre une page, garde **Commence par** et écris `/movie/` dans **Adresse**. Le `42` ne fait pas partie de l'adresse.

1. Dans **Éléments de la page**, choisis **Autre information**, puis **Une partie de l'adresse**.
2. Choisis **Une partie du chemin** et le **Numéro de la partie** : dans `/movie/42`, la partie 1 est `movie` et la partie 2 est `42`. Pour `?id=42`, choisis **Un paramètre ?** et écris `id` dans **Nom du paramètre**.
3. Donne-lui un **Nom**, comme `id`, puis choisis **Enregistrer**.

![Feuille Partie de l'adresse avec le numéro et le nom](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Feuille Partie de l'adresse avec le numéro et le nom.")

Utilise `{id}` dans un texte ou un lien, ou choisis l'élément dans une [condition](/guides/presence-creator-conditions).

![Liste des éléments de la page avec l'élément lu dans l'adresse](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Liste des éléments de la page avec l'élément lu dans l'adresse.")

Pour distinguer des pages proches, donne à chaque sorte sa propre page :

| Page | Type de correspondance | Adresse |
| --- | --- | --- |
| Publications d'un utilisateur | **Contient** | `/posts` |
| Profil | **Commence par** | `/user/` |
| Film | **Commence par** | `/movie/` |

- Nowly utilise la première page qui correspond : place la page des publications au-dessus de celle du profil.
- **Utiliser l'adresse de l'onglet actuel** remplit le champ à partir de ton onglet ouvert. Le début de l'adresse est gardé jusqu'à la première partie qui ressemble à un identifiant (un nombre ou un long code) et un élément `id` est ajouté pour elle. Une partie lisible comme `/user/alice` reste dans l'adresse : vérifie le résultat.
- Les pages créées avec l'ancienne syntaxe de modèle (`/movie/[id]`) continuent de fonctionner et gardent leur type de correspondance.

![Champ d'adresse avec Commence par et /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Champ d'adresse avec Commence par et /video/.")

## Utiliser une expression régulière

Pour une forme que le début de l'adresse ne sait pas décrire, choisis le **Type de correspondance** **Expression régulière**. Elle est testée sur l'adresse sans la partie après `?`, et les majuscules sont ignorées. Elle n'est pas ancrée : commence-la par `^` et termine-la par `$` pour viser toute l'adresse.

Par exemple, `^/(movie|tv)/\d+$` correspond à `/movie/42` et `/tv/7`, mais pas à `/movie/inception`. Une expression invalide est signalée tant que tu ne la corriges pas.

![Type de correspondance Expression régulière avec une adresse](https://images.nowly.me/guides-screenshots/presence-creator/18-page-address-regex.png "Type de correspondance Expression régulière avec une adresse.")

Pour couvrir plusieurs formes avec une seule page, utilise plutôt **Ajouter une adresse** : jusqu'à 10 adresses avec le même type de correspondance, et une seule suffit.

## Ordonner les pages

Nowly utilise la première page qui correspond. Place les pages les plus précises en haut et les plus larges en dernier, comme expliqué dans [Ajouter les pages d'un site](/guides/presence-creator-pages).

## Combiner des tests avec Et et Ou

Parfois l'adresse ne suffit pas, par exemple quand un direct et son replay partagent la même adresse. Ajoute une [condition](/guides/presence-creator-conditions) à la page :

1. Sous **Conditions**, choisis **Ajouter**.
2. Sous **Si**, choisis un **Élément de la page**, la **Condition** et la valeur, par exemple le titre **contient** `live`.
3. Choisis **Ajouter un test** pour en ajouter un autre, par exemple l'adresse de la page **correspond au motif** `/live/`.
4. À partir du deuxième test, **Combiner les tests** propose **Et** (tous les tests doivent être vrais) et **Ou** (un seul suffit).
5. Sous **Alors**, choisis **Ajouter une action**, puis **Terminé**.

- Un seul choix s'applique à tous les tests, il n'y a pas de groupes. Une condition contient jusqu'à 4 tests. Pour mélanger Et et Ou, écris deux conditions : la dernière qui modifie un élément l'emporte.
- Si un test pointe vers un élément supprimé ou a une valeur invalide, toute la condition ne fait rien et elle est signalée.

Termine par le [test en direct](/guides/presence-creator-test-troubleshooting) sur une vraie page de chaque type.
