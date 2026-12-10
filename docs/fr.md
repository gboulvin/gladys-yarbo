# Yarbo

Pilotez et suivez votre robot de jardin multifonction Yarbo depuis Gladys (accès cloud).

## Installation

Dans Gladys, ouvrez **Intégrations**, puis le store des intégrations externes, cherchez **Yarbo** et cliquez sur **Installer**.

## Configuration

Ouvrez l'onglet **Configuration** et saisissez l'e-mail et le mot de passe du compte de l'application Yarbo, l'adresse de l'API cloud et l'intervalle de rafraîchissement. **Tester la connexion** permet de les vérifier.

> Yarbo ne publie pas d'API officielle. Les points d'accès cloud utilisés viennent de travaux communautaires et ne sont pas vérifiés : en cas d'échec, vérifiez l'adresse de l'API et les logs de l'intégration.

## Appareils

Chaque robot du compte devient un appareil (identifié par son numéro de série) avec le niveau de batterie, l'état (au travail, en charge, au repos, erreur), un interrupteur de phare et un bouton de retour à la charge.

## Scènes et tableaux de bord

- **Déclencheurs** : _État du robot modifié_ et _Batterie du robot faible_ (sous 20 %).
- **Actions** : _Renvoyer le robot à la charge_, _Allumer ou éteindre le phare du robot_, _Rafraîchir les robots_.
- **Widget** _Robots Yarbo_ : batterie, état et bouton de retour à la charge pour chaque robot.

## Aide

Une question ou un problème ? Demandez sur le [forum de la communauté Gladys](https://community.gladysassistant.com) ou ouvrez un ticket sur le [dépôt GitHub](https://github.com/gboulvin/gladys-yarbo/issues).
