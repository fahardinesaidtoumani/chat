# 🚀 Guide de Démarrage - Chat FhrCreate

## 🎯 Démarrage Rapide (5 minutes)

### **1. Installation des Dépendances**

```bash
cd chat-v2
npm install
```

### **2. Configuration de la Base de Données**

```bash
# Créer le fichier .env local
cp .env.example .env

# Éditer .env avec vos configurations
# DATABASE_URL="postgresql://username:password@localhost:5432/chatv2"
```

### **3. Initialisation de Prisma**

```bash
# Générer le client Prisma
npx prisma generate

# Créer la base de données et tables
npx prisma db push

# (Optionnel) Interface graphique de la DB
npx prisma studio
```

### **4. Lancement du Projet**

```bash
# Mode développement avec Turbopack
npm run dev

# Accessible sur http://localhost:3000
```

## 🏗 Structure du Projet Expliquée

```
chat-v2/
├── src/
│   ├── app/                    # 🎯 Next.js App Router
│   │   ├── (auth)/            # 🔐 Pages d'authentification
│   │   ├── (chat)/            # 💬 Pages de chat
│   │   ├── api/               # 🚀 API Routes Next.js
│   │   └── layout.tsx         # 📱 Layout principal PWA
│   │
│   ├── components/            # 🧩 Composants React
│   │   ├── ui/               # 🎨 Composants de base (boutons, inputs)
│   │   ├── chat/             # 💬 Composants spécifiques au chat
│   │   ├── auth/             # 🔐 Composants d'authentification
│   │   └── layout/           # 📱 Composants de mise en page
│   │
│   ├── lib/                  # 🛠 Utilitaires et configuration
│   │   ├── prisma.ts         # 🗄 Client base de données
│   │   ├── socket.ts         # 🔄 Configuration Socket.io
│   │   ├── webauth.ts        # 🔐 Configuration WebAuthn
│   │   └── redis.ts          # 💾 Client cache Redis
│   │
│   ├── hooks/                # 🪝 Hooks React personnalisés
│   │   ├── useSocket.ts      # 🔄 Hook Socket.io
│   │   ├── useWebAuth.ts     # 🔐 Hook WebAuthn
│   │   └── useMessages.ts    # 💬 Hook gestion messages
│   │
│   ├── stores/               # 📦 État global Zustand
│   │   ├── auth.ts           # 🔐 Store authentification
│   │   ├── chat.ts           # 💬 Store chat et messages
│   │   └── contacts.ts       # 👥 Store gestion contacts
│   │
│   └── types/                # 📝 Types TypeScript
│       └── index.ts          # 🎯 Tous les types de l'app
│
├── prisma/                   # 🗄 Configuration base de données
│   ├── schema.prisma         # 📋 Schéma de la DB
│   └── migrations/           # 🔄 Migrations automatiques
│
├── public/                   # 📁 Fichiers statiques
│   ├── manifest.json         # 📱 Manifeste PWA
│   ├── sw.js                 # ⚙️ Service Worker
│   └── icons/                # 🖼 Icônes PWA (toutes tailles)
│
└── server/                   # 🖥 Serveur Socket.io personnalisé
    ├── socket.ts             # 🔄 Gestionnaire événements
    └── index.ts              # 🚀 Point d'entrée serveur
```

## 🔐 Configuration WebAuthn

### **Étapes de Configuration**

1. **HTTPS Obligatoire** (même en local avec certificat self-signed)
2. **Domaine configuré** dans `.env`
3. **Navigateur compatible** (Chrome/Safari/Firefox récents)

```typescript
// src/lib/webauth.ts - Configuration automatique
export const webAuthnConfig = {
  rpName: process.env.WEBAUTHN_RP_NAME || "Chat FhrCreate",
  rpID: process.env.WEBAUTHN_RP_ID || "localhost",
  origin: process.env.WEBAUTHN_ORIGIN || "https://localhost:3000",
  timeout: 60000,
  attestationType: 'indirect' as const,
  userVerification: 'required' as const,
}
```

## 📱 Fonctionnalités PWA Incluses

### **✅ Déjà Configuré**

- 📱 **Manifeste complet** : Installation sur mobile
- ⚙️ **Service Worker** : Cache intelligent + offline
- 🔔 **Notifications Push** : VAPID configuré
- 🖼 **Icônes** : Toutes tailles iOS/Android
- 📲 **Shortcuts** : Raccourcis application
- 🔄 **Background Sync** : Synchronisation hors ligne

### **Test sur Mobile**

1. Ouvrir Chrome mobile sur `https://votre-domain.com`
2. Menu → "Ajouter à l'écran d'accueil"
3. L'app s'installe comme une app native !

## 🔄 Fonctionnalités Temps Réel

### **Socket.io Événements**

```typescript
// Côté client - Déjà configuré
const socket = useSocket()

// Envoyer un message
socket.emit('message:send', {
  content: 'Hello!',
  conversationId: 'conv_123'
})

// Recevoir des messages
socket.on('message:new', (message) => {
  // Ajout automatique au store
})

// Indicateur "en train d'écrire"
socket.emit('typing:start', conversationId)
socket.emit('typing:stop', conversationId)
```

## 🎨 Animations Fluides

### **Framer Motion Préconfigurée**

```tsx
// Exemple d'animation de message
<motion.div
  initial={{ opacity: 0, y: 20 }}
  animate={{ opacity: 1, y: 0 }}
  exit={{ opacity: 0, y: -20 }}
  layout
  className="message"
>
  {message.content}
</motion.div>
```

## 🗄 Base de Données

### **Modèles Principaux**

- 👤 **User** : Utilisateurs avec WebAuthn
- 💬 **Message** : Messages avec statuts (lu/non-lu)
- 🗨 **Conversation** : Conversations directes/groupes
- 👥 **Contact** : Relations entre utilisateurs
- 🔔 **PushSubscription** : Abonnements notifications

### **Requêtes Type-Safe**

```typescript
// Récupérer une conversation avec messages
const conversation = await prisma.conversation.findUnique({
  where: { id: conversationId },
  include: {
    messages: {
      include: { sender: true },
      orderBy: { createdAt: 'asc' }
    },
    participants: {
      include: { user: true }
    }
  }
})
```

## 🚀 Commandes Utiles

### **Développement**

```bash
# Lancement avec Turbopack (très rapide)
npm run dev

# Linting et formatage
npm run lint
npm run lint:fix

# Build de production
npm run build
npm run start
```

### **Base de Données**

```bash
# Réinitialiser la DB
npx prisma db push --force-reset

# Voir les données
npx prisma studio

# Générer une migration
npx prisma migrate dev --name nom_migration
```

### **Déploiement**

```bash
# Build optimisé
npm run build

# Test du build
npm run start

# Deploy sur Vercel (recommandé)
npx vercel
```

## 🎯 Prochaines Étapes

### **Phase 1 : MVP (1-2 semaines)**

1. ✅ Structure et configuration → **FAIT**
2. 🔄 Authentification WebAuthn
3. 💬 Interface de chat basique
4. 📱 PWA fonctionnelle
5. 🔔 Notifications push

### **Phase 2 : Fonctionnalités Avancées (2-4 semaines)**

1. 🎨 Animations et UX polies
2. 👥 Gestion des contacts
3. 🔍 Recherche dans les messages
4. 📁 Partage de fichiers/images
5. 😊 Réactions aux messages

### **Phase 3 : Chat Vocal (4-6 semaines)**

1. 🎤 Enregistrement/lecture audio
2. 📞 Appels vocaux WebRTC
3. 📹 Appels vidéo
4. 🔊 Conférences groupe

## 🆘 Support et Documentation

### **Ressources Utiles**

- 📖 [Next.js Docs](https://nextjs.org/docs)
- 🔄 [Socket.io Guide](https://socket.io/docs/)
- 🗄 [Prisma Docs](https://www.prisma.io/docs)
- 🔐 [WebAuthn Guide](https://webauthn.guide/)
- 🎨 [Framer Motion](https://www.framer.com/motion/)

### **Debugging**

```bash
# Logs détaillés Prisma
DEBUG="prisma*" npm run dev

# Logs Socket.io
DEBUG="socket.io*" npm run dev

# Vérifier PWA
# Chrome DevTools → Application → Service Workers
```

## 🎉 Félicitations !

Vous avez maintenant une **base solide** pour votre application de messagerie moderne ! 

Cette architecture vous donne :
- ⚡ **Performance** maximale
- 📱 **Expérience mobile** native  
- 🔒 **Sécurité** de pointe
- 🚀 **Évolutivité** pour le futur

**Prêt à révolutionner la messagerie ! 🚀**