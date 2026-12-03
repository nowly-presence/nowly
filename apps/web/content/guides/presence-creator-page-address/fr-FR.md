---
title: Utiliser l'adresse de la page dans un statut
description: Prends une partie de l'adresse de la page, comme un identifiant ou une recherche, comme élément de la page et utilise-la dans des textes, des liens et des conditions dans le créateur de présences Nowly (bêta).
category: creator
order: 10
updated: 2026-12-03
related: presence-creator-clean-text, presence-creator-page-content, presence-creator-detail-vs-profile
---

Certaines informations n'apparaissent que dans l'adresse : un identifiant de vidéo, un nom d'utilisateur, une recherche. Le créateur peut la lire comme n'importe quel [élément de la page](/guides/presence-creator-page-content).

> Le créateur est en **bêta**. Les captures montrent l'aperçu de développement de Nowly en anglais avec des données simulées, pas une vraie connexion à Discord.

## Prendre une partie de l'adresse

1. Dans **Éléments de la page**, choisis **Autre information**, puis **Une partie de l'adresse**.
2. Choisis **Une partie du chemin** et le **Numéro de la partie**, ou **Un paramètre ?** et son **Nom du paramètre**.
3. Donne-lui un **Nom**, puis choisis **Enregistrer**. **Trouvé sur la page** montre la valeur lue sur ton onglet ouvert.

Prends `https://site.com/watch/abc123?t=5` : la partie 1 est `watch`, la partie 2 est `abc123` et le paramètre `t` vaut `5`. Une partie absente donne une valeur vide, qui compte comme manquante. Tu peux rouvrir l'élément avec son bouton de modification pour changer la partie.

![Feuille Partie de l'adresse avec le numéro et le nom](https://images.nowly.me/guides-screenshots/presence-creator/25-address-part-sheet.png "Feuille Partie de l'adresse avec le numéro et le nom.")

![Liste des éléments de la page avec l'élément lu dans l'adresse](https://images.nowly.me/guides-screenshots/presence-creator/26-address-part-element.png "Liste des éléments de la page avec l'élément lu dans l'adresse.")

## Ajouter l'adresse complète de la page

1. Dans **Éléments de la page**, choisis **Autre information**.
2. Dans **Informations cachées de la page**, choisis **Adresse de la page**.

![Feuille des informations cachées de la page](https://images.nowly.me/guides-screenshots/presence-creator/27-more-information-sheet.png "Feuille des informations cachées de la page.")

Cet élément contient l'adresse complète, avec les parties après `?` et `#`. C'est différent de l'adresse d'une page détectée, qui ne compare que le chemin et ignore ce qui suit `?` (voir [Distinguer une page de détail d'un profil](/guides/presence-creator-detail-vs-profile)).

L'adresse est lue sur ton appareil. Elle n'arrive sur Discord que si tu la mets dans un texte ou un lien : n'utilise que ce que tu acceptes de montrer sur ton profil.

![Liste des éléments de la page avec l'adresse de la page](https://images.nowly.me/guides-screenshots/presence-creator/19-element-page-address.png "Liste des éléments de la page avec l'adresse de la page.")

## En lire une partie

Choisis la baguette magique à côté de l'élément, puis ajoute des blocs (voir [Nettoyer et découper un texte](/guides/presence-creator-clean-text)). Prenons `https://site.com/watch/abc123?t=5` :

- **Trouver le motif** `/watch/([^/?#]+)` garde `abc123` : la partie entre parenthèses.
- Ou **Garder ce qui suit** `/watch/`, puis **Découper à** `?` en gardant la première partie : toujours `abc123`.
- **Trouver le motif** `[?&]t=(\d+)` garde `5`, la valeur du paramètre `t`.

**Exemple** commence par l'adresse lue quand tu as choisi l'élément. Saisis une autre adresse pour essayer tes blocs. Un bloc qui ne trouve rien donne un résultat vide, qui compte comme manquant.

## Utiliser le résultat

- Dans un texte, écris le nom de l'élément entre accolades, comme `{videoId}`.
- Dans le lien d'un bouton ou d'une image, utilise un lien personnalisé commençant par `https://`, comme `https://site.com/watch/{videoId}`. Le bouton ou l'image est ignoré tant que la valeur manque.
- Dans une [condition](/guides/presence-creator-conditions), choisis l'élément sous **Élément de la page**, par exemple l'adresse **contient** `/live/`.

Vérifie les valeurs avec le [test en direct](/guides/presence-creator-test-troubleshooting) sur une vraie page.
