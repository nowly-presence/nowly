---
title: Envoyer, suivre la relecture et gérer ses brouillons
description: Envoyer une présence en relecture, comprendre les statuts, synchroniser, exporter ou supprimer ses brouillons dans le créateur (bêta).
category: creator
order: 7
updated: 2026-11-28
related: create-presence-without-code, presence-creator-test-troubleshooting
---

Quand toutes les étapes sont complètes, envoyez votre présence à l'équipe Nowly pour relecture.

> Le créateur est en **bêta**. Les captures montrent l'aperçu de développement de Nowly en anglais, avec des données simulées, pas un envoi ni une connexion Discord réels.

## Connecter votre compte

L'envoi demande un compte Nowly, avec connexion par Discord uniquement, et l'autorisation de publier.

1. À l'étape **Vérifier et envoyer**, repérez la carte **Connectez-vous pour envoyer** ou **Autoriser la publication** et choisissez **Continuer avec Discord**.
2. Sur account.nowly.me, connectez-vous si on vous le demande, puis choisissez **Connecter l’extension**.
3. Revenez à l'extension.

Le nom de votre compte et votre compte Discord sont affichés comme auteur de la présence.

## Envoyer

![Étape Vérifier et envoyer avec le récapitulatif](https://images.nowly.me/guides-screenshots/presence-creator/13-review.png "Le récapitulatif indique ce qui est complet et ce qui reste à corriger.")

Le récapitulatif montre chaque étape. **Envoyer en validation** reste désactivé tant qu'il reste des problèmes. Un compte peut envoyer au maximum **5 fois par heure**.

> Envoyer, c'est proposer une publication. Les images, les textes, la définition des pages, les valeurs d'exemple et votre nom d'auteur sont envoyés à Nowly. Si la présence est ajoutée, son code, ses textes, ses images et le nom de l'auteur se retrouvent dans un dépôt public.

## Suivre la relecture

![Chronologie du statut après l'envoi](https://images.nowly.me/guides-screenshots/presence-creator/14-submission-status.png "Suivez le statut depuis l'étape de vérification.")

| Statut | Signification |
| --- | --- |
| Brouillon | Pas encore envoyée |
| En attente de validation | L'équipe Nowly doit la relire |
| Modifications demandées | Modifiez la présence et renvoyez-la |
| Approuvée | Acceptée, pas encore ajoutée |
| En cours d'ajout | Ajout en cours par une pull request sur le dépôt des présences |
| Publiée | Disponible dans la bibliothèque |
| Refusée | Non retenue ; vous pouvez la modifier et la renvoyer |

**Actualiser le statut** met à jour un envoi en cours. Les commentaires de relecture, généraux ou liés à un champ précis, apparaissent à l'étape de vérification et sur account.nowly.me dans **Vos créations**, avec l'historique.

Après **Modifications demandées** ou **Refusée**, modifiez le brouillon : **Renvoyer** s'active dès que quelque chose a changé. Vous ne pouvez pas envoyer une autre version tant que la présence est en attente, approuvée ou en cours d'ajout. Un seul envoi peut être ouvert par nom de présence, et les présences qui n'ont pas été faites avec le créateur ne peuvent pas y être modifiées.

## Après la publication

Tout le monde peut installer votre présence depuis la bibliothèque. Envoyer une mise à jour d'une présence publiée depuis le créateur n'est **pas encore possible**, même si vous pouvez ouvrir et modifier le brouillon. Adressez-vous au [serveur Discord de Nowly](https://discord.gg/MnZap7czgB).

## Gérer vos brouillons

![Onglet Créer avec les brouillons et la ligne d'importation](https://images.nowly.me/guides-screenshots/presence-creator/15-draft-list.png "Les brouillons sont regroupés selon leur avancement.")

Les brouillons sont enregistrés dans votre navigateur et classés sous **À terminer**, **En validation**, **Publiée** et **Refusée**.

- **Synchronisation** : avec l'autorisation de publier, les brouillons suivent votre compte d'un appareil à l'autre. La dernière modification l'emporte. Le compte garde jusqu'à 20 brouillons d'environ 3 Mo chacun.
- **Export et import** : **Exporter le brouillon** télécharge un fichier JSON. **Importer un brouillon** lit un fichier de 8 Mo maximum et crée un nouveau brouillon sans statut d'envoi.
- **Suppression** : seul un brouillon jamais envoyé peut être supprimé. C'est définitif et, avec la synchronisation, il est aussi effacé de votre compte.

L'export et la suppression de votre compte Nowly concernent aussi vos envois.

## Pour les développeurs

À l'étape de vérification, **Fichiers générés** montre le code généré. Une fois tous les problèmes réglés, **Télécharger (.zip)** télécharge les fichiers sources et les images. Cette archive contient du code source : elle ne s'installe pas telle quelle dans l'extension.
