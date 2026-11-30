---
title: Tester et dépanner
description: Utiliser le test en direct, afficher le résultat sur son Discord et corriger éléments ou adresses dans le créateur de présences (bêta).
category: creator
order: 6
updated: 2026-11-28
related: presence-creator-pages, presence-creator-page-content, rich-presence-not-showing
---

Testez chaque page sur le vrai site avant d'[envoyer votre présence](/guides/presence-creator-submit).

> Le créateur est en **bêta**. La capture montre l'aperçu de développement de Nowly en anglais, avec des données simulées, pas une connexion Discord réelle.

## Lancer un test en direct

![Test en direct d'une page avec l'aperçu Discord](https://images.nowly.me/guides-screenshots/presence-creator/12-live-test.png "L'aperçu suit ce que montre l'onglet actuel.")

1. Ouvrez la page du site dans l'onglet actuel.
2. Dans l'éditeur de page, sous **Test en direct**, choisissez **Tester**.
3. Le créateur lit l'onglet environ toutes les 3 secondes et met l'aperçu à jour.
4. Choisissez **Arrêter** quand vous avez terminé.

Activez **Afficher sur mon Discord** pour voir le résultat sur votre profil. **Nowly Desktop** doit être connecté et le partage ne doit pas être en pause. L'affichage ne dure que le temps du test, puis votre activité habituelle revient. Le logo et l'icône ne sont pas envoyés pendant ce test, car ils ne sont pas encore en ligne.

## Ce que le test ne couvre pas

- Il ne teste que la page en cours de modification. Il ne dit pas si une page placée plus haut correspond aussi.
- Il ne montre pas le statut des [autres pages du site](/guides/presence-creator-pages).
- L'aperçu peut s'afficher alors qu'un élément de la première ligne manque. La présence publiée n'affiche rien dans ce cas, sauf si une condition remplace cette ligne.

## Les avertissements

| Message | Que faire |
| --- | --- |
| L'onglet actuel ne correspond pas à l'adresse de cette page. | Vérifiez l'adresse et le type de correspondance, ou ouvrez la bonne page |
| {title} est introuvable sur la page. | Ouvrez une page qui le contient, ou sélectionnez-le à nouveau |
| Ouvrez d'abord le site dans l'onglet actuel. | Placez-vous sur l'onglet du site |
| Nowly n'arrive pas à joindre cet onglet. Rechargez la page et réessayez. | Rechargez la page |
| Le partage est en pause. Reprenez-le pour tester sur Discord. | Reprenez le partage |
| Nowly Desktop n'est pas connecté. | Ouvrez Nowly Desktop et vérifiez la connexion |

## Les problèmes courants

- **L'onglet était ouvert avant l'installation ou la mise à jour de Nowly.** Rechargez-le.
- **Un élément n'est plus trouvé.** Il est repéré à partir du HTML du site. Après un changement de mise en page, retirez-le et sélectionnez-le à nouveau.
- **Un élément ne peut pas être sélectionné.** Le contenu d'un cadre intégré (iframe) ne peut pas être lu. Le titre de l'onglet ou l'aperçu de lien peuvent aider.
- **La progression du média est fausse.** Seul le premier lecteur vidéo ou audio de la page principale est lu.
- **Une image ou un lien reste vide.** Sélectionnez l'image ou le lien lui-même. Les images doivent utiliser `https`.
- **Rien n'apparaît.** Vérifiez la première ligne et toute [condition](/guides/presence-creator-conditions) qui masque l'activité.
- **Étape suivante est désactivé.** Corrigez les messages affichés au-dessus des boutons.

Si le créateur fonctionne mais que Discord reste vide, suivez le [guide de dépannage Rich Presence](/guides/rich-presence-not-showing).
