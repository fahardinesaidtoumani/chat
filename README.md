# Chat FhrCreate - Application de Messagerie Moderne

## 🎯 Vision du Projet

Une application de messagerie instantanée style Instagram, axée sur la simplicité et la performance, avec les fonctionnalités suivantes :

### ✨ Fonctionnalités Actuelles
- 🔐 **Authentification WebAuth** (Face ID, Touch ID, clés de sécurité)
- 💬 **Messagerie temps réel** avec Socket.io
- 👥 **Gestion des contacts** et ajout d'utilisateurs
- 📱 **PWA native** installable sur mobile via Chrome
- 🔔 **Notifications push** en arrière-plan
- ✅ **Statuts des messages** (envoyé, reçu, lu)
- ⌨️ **Indicateur "en train d'écrire"**
- 🟢 **Statut en ligne/hors ligne** des utilisateurs

### 🚀 Fonctionnalités Futures
- 🎤 **Chat vocal** en temps réel
- 📞 **Appels vocaux/vidéo** via WebRTC
- 📂 **Partage de fichiers**
- 🎨 **Réactions aux messages**

## 🛠 Stack Technologique

### Frontend
- **Next.js 15** avec App Router + TypeScript
- **Tailwind CSS 4** pour le styling
- **Framer Motion** pour les animations fluides
- **Zustand** pour la gestion d'état
- **React Query** pour la gestion des données

### Backend
- **Next.js API Routes** + Express.js hybride
- **Socket.io** pour le temps réel
- **Prisma** + PostgreSQL pour la base de données
- **Redis** pour le cache et les sessions
- **WebAuthn** pour l'authentification

### PWA & Mobile
- **Service Worker** automatique avec Workbox
- **Web Push API** pour les notifications
- **Manifest.json** optimisé pour l'installation
- **WebRTC** préparé pour le futur chat vocal

## 🏗 Architecture

```
chat-v2/
├── src/
│   ├── app/                 # Next.js App Router
│   │   ├── (auth)/         # Groupes de routes auth
│   │   ├── (chat)/         # Groupes de routes chat
│   │   ├── api/            # API Routes
│   │   └── globals.css     # Styles globaux
│   ├── components/         # Composants React
│   │   ├── ui/            # Composants UI génériques
│   │   ├── chat/          # Composants spécifiques au chat
│   │   └── auth/          # Composants d'authentification
│   ├── lib/               # Utilitaires et configuration
│   │   ├── prisma.ts      # Client Prisma
│   │   ├── socket.ts      # Configuration Socket.io
│   │   ├── webauth.ts     # Configuration WebAuthn
│   │   └── redis.ts       # Client Redis
│   ├── hooks/             # Hooks React personnalisés
│   ├── stores/            # Stores Zustand
│   └── types/             # Types TypeScript
├── prisma/
│   ├── schema.prisma      # Schéma de base de données
│   └── migrations/        # Migrations
├── public/
│   ├── manifest.json      # Manifeste PWA
│   ├── sw.js             # Service Worker
│   └── icons/            # Icônes PWA
└── server/               # Serveur Express personnalisé
    ├── socket.ts         # Gestionnaire Socket.io
    └── index.ts          # Point d'entrée serveur
```

## 🚦 Démarrage Rapide

```bash
# Installation des dépendances
npm install

# Configuration de la base de données
npx prisma generate
npx prisma db push

# Lancement en développement
npm run dev
```

## 🎨 Pourquoi Cette Stack ?

### **Next.js 15 + TypeScript**
- ✅ **App Router** : Routage moderne et performant
- ✅ **PWA native** : Service Worker automatique
- ✅ **SSR/SSG** : Performance optimale
- ✅ **API Routes** : Backend intégré

### **Socket.io**
- ✅ **Temps réel** : Messages instantanés
- ✅ **Fallback** : Compatible avec tous les navigateurs
- ✅ **Rooms** : Gestion des conversations
- ✅ **Events** : Typing indicators, statuts

### **Prisma + PostgreSQL**
- ✅ **Type-safe** : ORM moderne avec TypeScript
- ✅ **Migrations** : Évolution de schéma simplifiée
- ✅ **Performance** : Optimisations automatiques
- ✅ **Scalabilité** : PostgreSQL pour la croissance

### **Zustand + React Query**
- ✅ **Léger** : State management minimal
- ✅ **Cache intelligent** : Synchronisation automatique
- ✅ **Optimistic updates** : UX réactive

### **Framer Motion**
- ✅ **Animations fluides** : 60fps garantis
- ✅ **Gestures** : Support tactile mobile
- ✅ **Layout animations** : Transitions automatiques

## 🔮 Préparation pour l'Avenir

Cette architecture anticipe les fonctionnalités futures :

- **WebRTC** : Prêt pour chat vocal/vidéo
- **Web Workers** : Traitement en arrière-plan
- **IndexedDB** : Stockage local avancé
- **Microservices** : Séparation possible des services

## 🌟 Avantages par rapport à Laravel

| Aspect | Next.js Stack | Laravel |
|--------|---------------|---------|
| **PWA Native** | ✅ Intégré | ❌ Configuration complexe |
| **Temps Réel** | ✅ Socket.io natif | ❌ Broadcasting Laravel |
| **Mobile First** | ✅ React optimisé | ❌ Blade + JS séparé |
| **TypeScript** | ✅ Full-stack | ❌ Backend PHP |
| **Performance** | ✅ SSR + Cache | ❌ Plus lourd |
| **WebRTC** | ✅ Prêt à l'emploi | ❌ Intégration complexe |
| **Déploiement** | ✅ Vercel/Netlify | ❌ Serveur PHP requis |