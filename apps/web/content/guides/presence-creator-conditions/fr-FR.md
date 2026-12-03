---
title: Changer le statut avec des conditions
description: Selon un élément de la page, changer textes, images ou boutons, ou masquer l'activité avec le créateur de présences de Nowly (bêta).
category: creator
order: 5
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting
---

Une condition modifie le statut selon ce que montre la page : un autre texte pour un direct, un bouton masqué, ou aucune activité. Il faut au moins un [élément de page](/guides/presence-creator-page-content).

> Le créateur est en **bêta**. La capture montre l'aperçu de développement de Nowly en anglais, avec des données simulées, pas une connexion Discord réelle.

![Éditeur de condition : si title contient lo-fi, changer la seconde ligne](https://images.nowly.me/guides-screenshots/presence-creator/11-condition.png "Si title contient lo-fi, modifier la seconde ligne.")

## Créer une condition

1. Dans l'éditeur de page, repérez **Conditions** et choisissez **Ajouter**.
2. Sous **Si**, choisissez l'**Élément de la page**, la façon de **Lire la valeur comme**, la comparaison et, si besoin, la valeur.
3. Sous **Alors**, choisissez **Ajouter une action**.
4. Activez éventuellement **Sinon** pour agir quand la condition est fausse.
5. Choisissez **Terminé**.

Pour vérifier plusieurs choses à la fois, choisissez **Ajouter un test** (4 tests au maximum). **Combiner les tests** indique si la règle demande **Et** (tous les tests sont vrais) ou **Ou** (au moins un est vrai). Le choix vaut pour tous les tests de la règle, et **Retirer ce test** en supprime un.

![Condition avec deux tests reliés par Et](https://images.nowly.me/guides-screenshots/presence-creator/16-condition-and-or.png "Condition avec deux tests reliés par Et.")

La phrase sous la règle la vérifie avec la valeur d'exemple enregistrée lors de la sélection de l'élément. Utilisez le [test en direct](/guides/presence-creator-test-troubleshooting) pour vérifier la page actuelle.

Une partie de l'adresse de la page, comme un identifiant, est aussi un élément de la page : voir [Utiliser l'adresse de la page dans un statut](/guides/presence-creator-page-address).

## Les comparaisons

| Lue comme | Comparaisons possibles |
| --- | --- |
| Texte | contient, ne contient pas, est, n'est pas, commence par, finit par, correspond au motif, est vide, n'est pas vide |
| Nombre | est supérieur à, est au moins, est inférieur à, est au plus, est égal à, est différent de, est entre |
| Booléen | est sur la page, n'est pas sur la page |

- Les comparaisons de texte ignorent les majuscules et les espaces au début et à la fin. Le motif est une expression régulière, elle aussi insensible à la casse.
- Un nombre ne garde que les chiffres, les points et les signes moins : `1,284` se lit 1284, mais `1,5` se lit 15 et `1.2K` se lit 1.2.
- Un élément absent est un texte vide et n'est pas un nombre. Les comparaisons négatives comme **ne contient pas** ou **est différent de** sont alors vraies.
- Un booléen vérifie seulement si l'élément a une valeur.

## Les actions

| Groupe | Ce qui peut changer |
| --- | --- |
| Textes | Première ligne, seconde ligne, nom de l'activité, texte au survol de la grande image |
| Images | Grande image, petite image (dont votre icône) |
| Activité | Type d'activité, durée affichée |
| Boutons | Masquer un bouton, changer son texte ou son lien |
| Présence | Masquer l'activité |

## Ordre et limites

Les conditions sont lues de haut en bas, après le statut normal de la page. Quand deux changent la même chose, **la dernière gagne**. **Masquer la présence** retire l'activité quoi qu'il vienne ensuite.

Une page accepte 10 conditions, chaque branche 8 actions, et une valeur comparée 128 caractères. Une condition incomplète, ou qui vise un élément ou un bouton supprimé, bloque l'envoi tant qu'elle n'est pas corrigée.
