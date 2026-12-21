---
title: Ajouter les pages d'un site
description: Cibler les adresses, ordonner les pages, gérer la navigation et choisir le type d'activité dans le créateur de présences (bêta).
category: creator
order: 3
updated: 2026-12-03
related: presence-creator-page-content, presence-creator-test-troubleshooting, create-presence-without-code, presence-creator-page-address
---

Une présence affiche autre chose selon le type de page : une vidéo, une recherche, un profil. À l'étape **Pages détectées**, vous décrivez au moins une page, et jusqu'à 100.

> Le créateur est en **bêta**. Les captures montrent l'aperçu de développement de Nowly en anglais, avec des données simulées, pas une connexion Discord réelle.

![Étape des pages détectées avec les pages Video et Search et l'option de navigation](https://images.nowly.me/guides-screenshots/presence-creator/06-pages-list.png "Vos pages, dans l'ordre où elles sont essayées.")

## Ajouter une page

Choisissez **Ajouter une page**, puis donnez-lui un nom (40 caractères maximum), une adresse et un type d'activité.

![Haut de l'éditeur de page avec le nom Video, l'adresse /watch et le type d'activité](https://images.nowly.me/guides-screenshots/presence-creator/07-page-address.png "Réglez le nom de la page, son adresse et le type d'activité.")

L'adresse est la partie après le domaine, par exemple `/watch`. La partie après `?` n'est pas comparée.

| Type de correspondance | La page s'applique quand l'adresse |
| --- | --- |
| Commence par | débute par votre texte |
| Est exactement | est votre texte, avec ou sans `/` final |
| Contient | comporte votre texte n'importe où |
| Expression régulière | correspond à votre expression régulière, sans tenir compte des majuscules |
| Toutes les pages | est n'importe quelle adresse du site |

`/movie/` avec **Commence par** correspond à `/movie/42` et à toutes les pages en dessous. Pour distinguer `/user/42` de `/user/42/posts`, place la page la plus précise en premier : Nowly utilise la première page qui correspond. La partie qui change, comme le `42`, ne s'écrit pas dans l'adresse : prends-la comme élément de la page (voir [Distinguer une page de détail d'un profil](/guides/presence-creator-detail-vs-profile)). Utilise **Expression régulière** seulement pour une forme que les autres types ne savent pas décrire. Une expression invalide bloque l'envoi tant que tu ne l'as pas corrigée. Plus de détails dans [Faire correspondre les adresses de pages](/guides/presence-creator-page-address).

- **Ajouter une adresse** permet à une page de couvrir jusqu'à 10 adresses avec le même type de correspondance, par exemple `/movie/` et `/tv/`. Une seule suffit.
- **Utiliser l'adresse de l'onglet actuel** remplit le champ à partir de ton onglet ouvert. L'onglet doit être sur le premier site de ta liste. Avec **Commence par**, le début de l'adresse est gardé jusqu'à la première partie qui ressemble à un identifiant, comme un nombre, et cette partie est ajoutée comme élément de la page.
- Si vous collez une adresse complète, seul son chemin est gardé. Une adresse d'un autre site est signalée.

![Champ d'adresse avec Commence par et /video/](https://images.nowly.me/guides-screenshots/presence-creator/24-page-address-start.png "Champ d'adresse avec Commence par et /video/.")

## Ordonner les pages

Nowly essaie les pages de haut en bas et utilise la **première qui correspond**. Faites-les glisser pour mettre les plus précises en premier. Une page à l'adresse vide, ou réglée sur **Toutes les pages**, correspond à tout : elle doit être la dernière.

## Les autres pages du site

Activez **Autres pages du site** pour afficher le nom de la présence avec une ligne « Navigue » sur les pages qui ne correspondent à aucune des vôtres. Les personnes qui installent la présence obtiennent un réglage **Afficher l'activité de navigation**, **désactivé par défaut**.

## Type d'activité

| Type | Pour |
| --- | --- |
| Regarde | Les vidéos, les séries et les lives |
| Écoute | La musique, les podcasts et la radio |
| Joue | Les jeux et tout le reste |
| En compétition | Les matchs et les tournois |

## Enregistrer ou annuler

Les modifications d'une page sont mises de côté tant que vous ne les validez pas. **Enregistrer, et étape suivante** enregistre et passe à **Vérifier et envoyer** ; utilisez **Retour** pour revenir à vos pages. **Annuler** abandonne les modifications. Si vous quittez autrement, le créateur propose **Enregistrer** ou **Ignorer**.

Le bouton d'enregistrement reste désactivé tant que la page a un problème, par exemple une première ligne vide. Ensuite, [choisissez ce que Discord affiche](/guides/presence-creator-page-content).
