---
title: Afficher plusieurs activités Discord en même temps
description: Pourquoi Discord n'affiche qu'une activité Nowly à la fois, quelles présences peuvent cohabiter et comment donner une application à une activité personnalisée.
category: discord
order: 20
updated: 2026-12-01
related: create-custom-discord-activity, control-what-discord-shows, rich-presence-not-showing, set-up-nowly
---

Vous regardez une vidéo pendant qu'un jeu, un document ou de la musique est ouvert : Discord peut afficher plusieurs activités, à condition que chacune vienne d'une **application Discord** différente.

## Ce qui s'affiche ensemble

- Les présences marquées **Multi-activités** dans la bibliothèque ont leur propre application. Elles s'affichent à côté de vos autres activités.
- Les autres présences partagent l'application de Nowly : une seule s'affiche, choisie par votre réglage de **sélection d'activité** (onglet actif ou ordre de priorité).
- **Cinq** activités au maximum s'affichent en même temps.

## Ce qu'il vous faut

- Une version récente de l'extension et de **Nowly Desktop**. Avec un ancien Nowly Desktop, une seule activité s'affiche sous Nowly.
- L'application Discord pour ordinateur, avec le partage d'activité autorisé.

## Désactiver

Les activités d'onglets en arrière-plan peuvent aussi s'afficher. Pour garder une seule activité, ouvrez les **Réglages** de l'extension et désactivez **Plusieurs activités à la fois**.

## Activités personnalisées

Une activité personnalisée prend normalement la place des présences qui utilisent l'application de Nowly. Donnez-lui son propre **ID d'application Discord** dans l'éditeur pour l'afficher à côté d'elles. Si une présence utilise le même ID, l'activité personnalisée la remplace.

Pour créer un ID, suivez la [documentation sur l'ID d'application Discord](https://docs.nowly.me/fr/presence-development/discord-application). L'ID est public : ne partagez jamais de secret client ni de jeton de bot.

## Si une seule activité s'affiche

1. Vérifiez que les présences ouvertes sont marquées **Multi-activités**.
2. Vérifiez que **Plusieurs activités à la fois** est activé.
3. Mettez Nowly Desktop à jour, puis redémarrez-le.
4. Suivez le [guide de dépannage](/guides/rich-presence-not-showing) si rien ne s'affiche.
