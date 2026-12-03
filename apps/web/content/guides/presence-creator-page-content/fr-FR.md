---
title: Choisir ce que Discord affiche
description: Sélectionner des éléments d'une page, rédiger les lignes, régler image, boutons et temps dans le créateur de présences (bêta).
category: creator
order: 4
updated: 2026-12-03
related: presence-creator-pages, presence-creator-conditions, presence-creator-test-troubleshooting, presence-creator-clean-text, presence-creator-page-address
---

Pour chaque [page](/guides/presence-creator-pages), vous choisissez les informations à lire et leur présentation sur Discord.

> Le créateur est en **bêta**. Les captures montrent l'aperçu de développement de Nowly en anglais, avec des données simulées, pas une connexion Discord réelle.

## Sélectionner des éléments

1. Ouvrez dans l'onglet actuel une page du site qui correspond.
2. Sous **Éléments de la page**, choisissez **Sélectionner**.
3. Visez l'élément voulu. Les flèches haut et bas élargissent ou resserrent la sélection. Cliquez ou appuyez sur Entrée pour valider, sur Échap pour annuler. La barre flottante peut être déplacée si elle gêne.
4. Dans **Nommez cet élément**, choisissez de le lire comme **Texte**, **Image** ou **Lien**, nommez-le, puis validez.

![Panneau Nommez cet élément affiché après la sélection d'un élément](https://images.nowly.me/guides-screenshots/presence-creator/09-variable-sheet.png "Un nom court transforme l'élément en variable (Name this element).")

Le nom ne garde que des lettres et des chiffres ; les caractères non latins sont retirés. Utilisez-le entre accolades dans vos textes, par exemple `{title}`. Pour une image ou un lien, sélectionnez l'image ou le lien lui-même, pas un bloc autour. Les images doivent avoir une adresse `https`.

Si un élément est difficile à cliquer, **Autre information** propose le titre de l'onglet ainsi que le titre, la description ou l'image de l'aperçu de lien. Tous les sites ne les fournissent pas. Une page peut avoir jusqu'à 12 éléments, et le contenu d'un cadre intégré ne peut pas être sélectionné. **Adresse de la page** donne l'adresse complète de la page, avec ses parties `?` et `#`. Elle est lue sur votre machine et n'atteint Discord que si vous l'utilisez dans un texte ou un lien.

Pour nettoyer un texte avant de l'utiliser, choisissez **Transformer title** sur l'élément (l'action porte le nom de l'élément). **Ajouter un bloc** un par un pour découper, remplacer, extraire, changer la casse ou limiter le texte, jusqu'à 8 blocs. **Découper en parties** crée plusieurs éléments d'un coup, par exemple avec **Créer 3 éléments**. Voir [Nettoyer un texte](/guides/presence-creator-clean-text).

> Chaque élément garde une **valeur d'exemple** lue sur la page. Elle est enregistrée dans le brouillon, synchronisée si les brouillons le sont, et envoyée avec la présence. Ne sélectionnez rien de personnel ou de privé : votre nom, une adresse e-mail, des messages privés.

## Rédiger les deux lignes

![Éléments title, channel et thumbnail avec les lignes Watching {title} et by {channel}](https://images.nowly.me/guides-screenshots/presence-creator/08-page-elements.png "Combinez vos mots et les éléments de la page.")

La **Première ligne** est obligatoire et la **Deuxième ligne** facultative, avec 128 caractères maximum. **Insérer** ajoute un élément à l'emplacement du curseur. Par exemple `Regarde {title}` puis `par {channel}`.

Si un élément utilisé par la première ligne manque sur la page, **aucune activité n'est affichée** pour cette page, sauf si une [condition](/guides/presence-creator-conditions) remplace cette ligne.

## Grande image, boutons et temps

![Choix de l'image, bouton Watch video et réglage de la durée affichée](https://images.nowly.me/guides-screenshots/presence-creator/10-image-buttons.png "Réglez la grande image, les boutons et le temps.")

| Grande image | Résultat |
| --- | --- |
| Logo | Votre logo, choisi par défaut |
| Sur la page | Une image sélectionnée sur la page |
| Adresse | Votre propre adresse `https`, qui peut contenir des `{variables}` |

Si une valeur nécessaire à l'image manque, le logo est utilisé.

Vous pouvez ajouter jusqu'à **deux boutons**, chacun avec un nom (32 caractères maximum) et un lien : **Page actuelle** (sans la partie après `?`), un lien choisi **Sur la page**, ou une adresse `https` personnalisée. Un bouton est omis tant qu'une valeur dont il a besoin manque. Les utilisateurs disposent d'un réglage **Afficher les boutons**, activé par défaut.

Sous **Durée affichée**, **Temps passé** compte le temps sur la page. **Progression du média** suit le premier lecteur vidéo ou audio de la page et revient au temps sur la page s'il n'y en a pas. Discord affiche toujours une durée.

Puis [testez la page](/guides/presence-creator-test-troubleshooting).
