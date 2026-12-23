# Chat FhrCreate

Application de messagerie web auto-hébergeable, basée sur Next.js, TypeScript,
Prisma, SQLite et Socket.IO. Chaque personne peut installer sa propre instance
et l'héberger sur son serveur.

## Fonctionnalités

- Authentification par WebAuthn (passkeys et clés de sécurité)
- Conversations et messages en temps réel
- Partage de médias, statuts de présence et indicateurs de lecture
- Notifications push et interface installable comme PWA
- Appels audio/vidéo via WebRTC

Les appels, notifications et médias nécessitent une configuration adaptée à
l'instance. Cette application ne fournit pas de chiffrement de bout en bout :
ne l'utilisez pas pour des échanges sensibles sans ajouter et auditer cette
fonctionnalité.

## Prérequis

- Node.js 20 ou plus récent et npm
- HTTPS en production (requis par WebAuthn et les notifications push)
- Une base de données SQLite locale pour le démarrage rapide

## Démarrage en local

```bash
git clone https://github.com/fahardinesaidtoumani/chat.git
cd chat
npm ci
cp .env.example .env
npx prisma generate
npx prisma db push
npm run dev:server
```

Avant de lancer les commandes, remplacez `SESSION_SECRET` dans `.env` par une
valeur aléatoire (par exemple `openssl rand -base64 32`). Ouvrez
[http://localhost:3010](http://localhost:3010). Pour WebAuthn en production,
configurez `WEBAUTHN_ORIGIN` et `WEBAUTHN_RP_ID` avec l'origine et le domaine
exacts de votre instance. Les notifications push sont désactivées tant que
vous n'avez pas généré et configuré vos propres clés VAPID.

## Déploiement

Avant d'exposer une instance sur Internet :

1. Utilisez HTTPS et configurez les paramètres WebAuthn pour votre domaine.
2. Créez vos propres secrets et clés VAPID ; ne réutilisez jamais les valeurs
   d'exemple dans un déploiement public.
3. Configurez un stockage persistant pour la base SQLite et les médias, et
   prévoyez des sauvegardes protégées.
4. N'exposez pas le serveur de développement. Examinez et adaptez la
   configuration Docker et reverse proxy à votre infrastructure.

Les instructions de déploiement existantes peuvent être spécifiques à
l'installation d'origine ; vérifiez-les avant de les appliquer telles quelles.
Les fichiers de secrets Kubernetes et les bases locales ne sont pas inclus ;
créez les Secrets Kubernetes dans votre cluster et ne les commitez jamais.
Le service Docker Compose conserve les données SQLite dans un volume nommé.

Les anciennes clés VAPID et autres secrets ont été exposés dans l'historique
public. L'administrateur de l'instance doit remplacer les secrets correspondants
dans son environnement de déploiement et renouveler les abonnements push avant
d'activer les notifications. Retirer des fichiers de Git ne révoque pas les clés.

## Développement

```bash
npm run dev:server # Next.js et Socket.IO sur le port 3010
npm run dev:next   # Next.js seul, sans le serveur Socket.IO personnalisé
npm run build      # build de production
npm start          # serveur personnalisé avec Socket.IO
```

Les changements de schéma Prisma peuvent être appliqués en développement avec
`npx prisma db push`. Sauvegardez vos données avant toute modification du schéma.

## Contributions

Les contributions sont les bienvenues : ouvrez une issue pour discuter d'un
changement important, puis proposez une pull request avec une description et
les vérifications effectuées. N'incluez jamais de secrets, de bases de données
personnelles, de clés privées ou de données d'utilisateurs dans une contribution.

## Licence

Distribué sous licence ISC. Voir [`LICENSE`](LICENSE).
