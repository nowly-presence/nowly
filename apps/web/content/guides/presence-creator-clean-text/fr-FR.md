---
title: Nettoyer et découper un texte
description: Transformer un titre brouillon en texte propre avec des blocs prêts à l'emploi, le découper en parties et réordonner les blocs par glisser-déposer dans le créateur de présences de Nowly (bêta).
category: creator
order: 9
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-page-address, presence-creator-conditions
---

Le titre d'une page contient souvent plus que ce que tu veux montrer, comme `NARUTO - Episode 12 | Site`. Tu peux construire un nouveau texte à partir d'un élément, un bloc à la fois. Il te faut au moins un [élément de la page](/guides/presence-creator-page-content). L'élément d'origine n'est pas modifié.

> Le créateur est en **bêta**. Les captures montrent l'aperçu de développement de Nowly en anglais avec des données simulées, pas une vraie connexion à Discord.

## Transformer un élément

1. Dans **Éléments de la page**, choisis la baguette magique à côté de l'élément.
2. Le premier bloc, **Partir de** ton élément, reste fixe. Sous **Exemple**, saisis une valeur à essayer : **Résultat** se met à jour au fur et à mesure.
3. Choisis **Ajouter un bloc**, puis une catégorie et touche un bloc. Il est ajouté à la fin.
4. Remplis les champs de la phrase du bloc.
5. Vérifie le **Nom**, puis choisis **Créer**.

Le nouvel élément s'utilise comme les autres : écris son nom entre accolades, comme `{episode}`, dans un texte.

![Feuille de transformation avec trois blocs](https://images.nowly.me/guides-screenshots/presence-creator/20-text-blocks.png "Feuille de transformation avec trois blocs.")

## Blocs prêts à l'emploi

![Palette de blocs prêts à l'emploi](https://images.nowly.me/guides-screenshots/presence-creator/21-text-blocks-palette.png "Palette de blocs prêts à l'emploi.")

| Catégorie | Blocs |
| --- | --- |
| **Découper** | Découper à ... et garder la ... ; Garder ce qui précède ... ; Garder ce qui suit ... ; Garder ce qui est entre ... et ... |
| **Remplacer** | Remplacer ... par ... ; Retirer ... au début ; Retirer ... à la fin |
| **Extraire** | Trouver le motif ... ; Garder uniquement les chiffres |
| **Casse** | Passer en minuscules ; Passer en MAJUSCULES ; Mettre la première lettre en majuscule |
| **Nettoyer** | Retirer les espaces autour du texte ; Fusionner les espaces répétés |
| **Limiter** | Couper à ... caractères ; Garder les ... premiers mots |
| **Par défaut** | Si vide, utiliser ... |

- Un élément contient jusqu'à 8 blocs, et chaque champ jusqu'à 64 caractères.
- La partie à garder peut être la première, la deuxième, la dernière ou un numéro de 1 à 20.
- **Trouver le motif** prend une expression régulière, sans tenir compte des majuscules. Il garde le premier groupe entre parenthèses, ou toute la correspondance s'il n'y en a pas.
- **Couper à** accepte de 1 à 128 caractères et ajoute des points de suspension quand il coupe. **Garder les ... premiers mots** accepte de 1 à 32.
- Les résultats sont nettoyés des espaces autour, et un résultat vide compte comme manquant. Utilise **Si vide, utiliser** pour toujours avoir un texte.
- Un bloc dont un champ est vide ou dont le motif est invalide devient rouge et bloque **Créer**.

## Exemple

Avec le titre `NARUTO - Episode 12 | Site` :

1. **Retirer ... à la fin** avec ` | Site` donne `NARUTO - Episode 12`.
2. **Découper à ... et garder la ...** avec ` - ` et la deuxième partie donne `Episode 12`.
3. **Garder uniquement les chiffres** donne `12`.

![Aperçu en direct d'un exemple et de son résultat](https://images.nowly.me/guides-screenshots/presence-creator/23-transform-preview.png "Aperçu en direct d'un exemple et de son résultat.")

## Ordonner par glisser-déposer

Chaque bloc travaille sur le résultat de celui du dessus. Fais glisser un bloc par sa poignée (**Glisser pour réorganiser**), ou sélectionne-le et utilise les flèches haut et bas. Le premier bloc reste fixe.

L'ordre compte. Dans l'exemple, placer **Garder uniquement les chiffres** en premier laisse `12`, et le découpage ne trouve plus son séparateur : le résultat est vide.

## Découper en parties

Quand un texte contient plusieurs morceaux, comme `Naruto - Episode 12 - Site`, crée-les tous d'un coup :

1. Dans la feuille de transformation, choisis **Découper en parties**.
2. Règle le **Séparateur** (` - ` par défaut) et le **Nombre de parties**, de 2 à 6. Chaque partie affiche sa valeur pour l'exemple.
3. Choisis le bouton de création, comme **Créer 3 éléments**.

Tu obtiens un élément par partie, nommé d'après l'original et le numéro de la partie. La page doit avoir de la place pour eux. Termine par le [test en direct](/guides/presence-creator-test-troubleshooting).

![Panneau Séparer en parties avec un élément par partie](https://images.nowly.me/guides-screenshots/presence-creator/22-split-parts.png "Panneau Séparer en parties avec un élément par partie.")
