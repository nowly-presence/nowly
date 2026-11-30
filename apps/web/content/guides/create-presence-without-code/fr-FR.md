---
title: Créer une présence Discord sans coder
description: Afficher un site sur Discord avec le créateur de présences de Nowly (bêta) : prérequis, les six étapes et un premier exemple, sans code.
category: creator
order: 1
updated: 2026-11-28
related: presence-creator-identity, presence-creator-pages, presence-creator-submit, create-your-first-presence
---

Une présence indique à Nowly ce qu'il faut afficher sur Discord quand vous utilisez un site. Avec le créateur de présences, vous la construisez depuis l'extension : vous ajoutez des images et des textes, puis vous cliquez sur la page pour choisir ce que Discord doit afficher. Nowly génère le code à votre place.

> Le créateur de présences est en **bêta** : certains écrans et certaines règles peuvent encore changer. Les captures montrent l'aperçu de développement de Nowly en anglais, avec des données simulées. Elles illustrent l'interface de l'extension, pas une connexion Discord réelle.

## Avant de commencer

- Utilisez Nowly **2.6.0 ou plus récent** sur un navigateur d'ordinateur : Chrome, un autre navigateur Chromium ou Firefox. Firefox pour mobile ne peut pas faire fonctionner l'extension.
- Aucun compte n'est nécessaire pour créer et modifier des brouillons. [Envoyer votre présence](/guides/presence-creator-submit) demande un compte Nowly, connecté avec Discord.
- Pour tester sur votre profil, ouvrez **Nowly Desktop** et l'application Discord pour ordinateur. Si vous découvrez Nowly, suivez [Configurer Nowly](/guides/set-up-nowly).
- Choisissez un site qui n'est pas encore dans la bibliothèque : deux présences ne peuvent pas porter le même nom.

## Ouvrir le créateur

![Onglet Créer avec la carte de bienvenue et le bouton de nouvelle présence](https://images.nowly.me/guides-screenshots/presence-creator/01-create-tab.png "Partez de l'onglet Créer (Create) avec Nouvelle présence (New presence).")

1. Ouvrez le panneau latéral de Nowly, puis l'onglet **Créer**. L'écran s'intitule **Créer une présence** et porte un badge **Bêta**.
2. Choisissez **Nouvelle présence**.

Quand une recherche dans la bibliothèque ne donne rien, le bouton **Créer la présence** y mène aussi. Si l'onglet n'apparaît pas, vérifiez **Réglages**, **Navigation** : il peut être masqué.

## Les six étapes

| Étape | Ce que vous faites | Guide |
| --- | --- | --- |
| Visuels | Ajouter une bannière, un logo et une icône | [Images et identité](/guides/presence-creator-identity) |
| Identité | Nommer le service, indiquer ses sites, sa couleur et sa catégorie | [Images et identité](/guides/presence-creator-identity) |
| Langue | Choisir la langue de rédaction et la traduction | [Langues](/guides/presence-creator-identity) |
| Descriptions | Décrire la présence pour la bibliothèque | [Descriptions](/guides/presence-creator-identity) |
| Pages détectées | Dire quelles pages comptent et ce que Discord affiche | [Pages](/guides/presence-creator-pages) |
| Vérifier et envoyer | Tout vérifier, puis envoyer | [Relecture](/guides/presence-creator-submit) |

## Un premier exemple

Prenons un site de vidéos. Remplacez les valeurs d'exemple par les vôtres.

1. Ajoutez les trois images et confirmez que vous pouvez utiliser la bannière.
2. Saisissez le nom du service et son domaine, par exemple `example-tube.com`.
3. Gardez **Faire traduire automatiquement** pour n'écrire que dans une langue.
4. Rédigez une description courte et au moins une fonctionnalité.
5. Choisissez **Ajouter une page**, nommez-la Vidéo et saisissez l'adresse `/watch`.
6. Ouvrez une vidéo dans l'onglet actuel, choisissez **Sélectionner**, cliquez sur le titre et nommez-le `title`. Le guide [Contenu d'une page](/guides/presence-creator-page-content) détaille cette étape.
7. Écrivez `Regarde {title}` comme première ligne.
8. Sous **Test en direct**, choisissez **Tester** pour [vérifier le résultat](/guides/presence-creator-test-troubleshooting).

## Passer d'une étape à l'autre

**Étape suivante** reste désactivé tant que l'étape en cours a un problème : le message au-dessus des boutons dit quoi corriger. Le sélecteur d'étape en haut ouvre **Aller à**, qui mène à n'importe quelle étape ou page. **Continuer plus tard** quitte le créateur. Le brouillon est enregistré dans le navigateur au fil de la saisie ; les modifications d'une page le sont quand vous les validez.

Vous pourrez ensuite faire varier le statut avec des [conditions](/guides/presence-creator-conditions). Si vous préférez écrire du code, voyez [Créer votre première présence Nowly](/guides/create-your-first-presence).
