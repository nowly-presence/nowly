---
title: Images, identité, langues et descriptions
description: Tailles des images, règles de nom et de domaine, traduction automatique ou manuelle et limites des descriptions dans le créateur (bêta).
category: creator
order: 2
updated: 2026-11-28
related: create-presence-without-code, presence-creator-pages
---

Les quatre premières étapes du [créateur de présences](/guides/create-presence-without-code) définissent l'apparence de votre présence dans la bibliothèque et sur Discord.

> Le créateur est en **bêta**. Les captures montrent l'aperçu de développement de Nowly en anglais, avec des données simulées, pas une connexion Discord réelle.

## Visuels

![Étape des visuels avec la bannière, le logo et l'icône ajoutés](https://images.nowly.me/guides-screenshots/presence-creator/02-visuals.png "Ajoutez la bannière (Banner), le logo et l'icône (Icon) à l'étape Visuals.")

| Image | Taille finale | Règles |
| --- | --- | --- |
| Bannière | 1920 x 1080, JPG | Recadrée pour remplir le cadre |
| Logo | 300 x 300, PNG | Avec son fond, recadré pour remplir le carré |
| Icône | 128 x 128, PNG | Fond transparent, ajustée dans le carré |

Vous pouvez importer des fichiers PNG, JPEG, WebP ou SVG de **12 Mo** maximum chacun. Nowly les redimensionne. Si une image a dû être agrandie, un avertissement signale qu'elle risque d'être floue. Une icône aux bords opaques est refusée.

Vous devez aussi cocher la case confirmant que la bannière est libre de droits ou fournie par le service, et que vous pouvez l'utiliser.

## Identité

![Étape d'identité remplie avec Example Tube, example-tube.com, une couleur et une catégorie](https://images.nowly.me/guides-screenshots/presence-creator/03-identity.png "Indiquez le nom du service, ses sites, sa couleur principale et sa catégorie.")

- **Nom du service** : de 1 à 40 caractères. Lettres, chiffres, espaces et `. + ! & ' -` sont acceptés, et il doit commencer par une lettre ou un chiffre. Le nom ne doit pas déjà être pris par une présence de la bibliothèque.
- **Sites web** : ajoutez au moins un domaine, sans `https://` ni `www`. Les sous-domaines sont inclus. Dix domaines au maximum sont acceptés.
- **Couleur principale** : suggérée à partir du logo, et modifiable.
- **Catégorie** : Streaming, Musique, Vidéo, Social, Jeux, Outils, IA, Apprentissage, Création ou Autre.

Vous ne saisissez pas d'auteur : c'est votre compte qui est affiché comme auteur à l'envoi.

## Langue

![Étape de langue avec la langue de rédaction et le choix de traduction](https://images.nowly.me/guides-screenshots/presence-creator/04-language.png "Choisissez la langue de rédaction, puis la façon d'obtenir les autres langues.")

La **Langue de rédaction** est détectée depuis votre navigateur. Choisissez ensuite une option :

- **Faire traduire automatiquement** : vous n'écrivez que dans cette langue. Nowly traduit dans toutes les langues du site avant la publication, avec Microsoft Azure AI Translator. Les noms entre accolades comme `{title}` sont conservés. Si une traduction est trop longue, un libellé de bouton garde le texte d'origine et les autres textes sont coupés à un mot.
- **Traduire moi-même** : vous choisissez les langues et rédigez chacune. L'anglais est obligatoire. Des onglets de langue apparaissent alors sur les descriptions et les textes des pages.

## Descriptions

![Étape des descriptions avec la description courte, la description longue et les fonctionnalités](https://images.nowly.me/guides-screenshots/presence-creator/05-descriptions.png "Décrivez ce que les gens liront avant d'installer la présence.")

| Champ | Obligatoire | Limite |
| --- | --- | --- |
| Description courte | Oui | 120 caractères |
| Description longue | Non | 600 caractères |
| Fonctionnalités | Au moins une | 5 au maximum, 80 caractères chacune |

En traduction manuelle, remplissez les champs obligatoires dans chaque langue choisie. Dites concrètement ce qui apparaît sur Discord.

Ensuite : [ajouter les pages du site](/guides/presence-creator-pages).
