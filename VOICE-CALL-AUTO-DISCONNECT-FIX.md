# 🔧 Correction des Déconnexions Automatiques d'Appels Vocaux

## 🎯 Problème Identifié
**Les appels vocaux se raccrochent automatiquement après quelques secondes**

## 🔍 Causes Principales Détectées

### 1. **Timeout de Reconnexion Trop Court** ⏱️
**Problème :** Le système attend seulement 5 secondes avant de terminer l'appel en cas de déconnexion temporaire.

**Code problématique dans `useVoiceCall.ts` ligne 287-294 :**
```typescript
} else if (peerConnection.connectionState === 'disconnected') {
    console.log('[VoiceCall] Connexion déconnectée, attente de reconnexion...');
    setTimeout(() => {
        if (peerConnection.connectionState === 'disconnected') {
            console.log('[VoiceCall] Reconnexion échouée, fin de l\'appel');
            endCall(); // ← RACCCROCHE AUTOMATIQUEMENT !
        }
    }, 5000); // ← SEULEMENT 5 SECONDES
```

### 2. **Gestion ICE Trop Agressive** 🧊
**Problème :** WebRTC peut avoir des déconnexions temporaires normales pendant la négociation ICE

### 3. **Configuration WebRTC Inadéquate** ⚙️
**Problème :** Manque de serveurs STUN/TURN pour certains réseaux

## ✅ Solutions à Implémenter

### **Solution 1 : Augmenter le Timeout de Reconnexion**
```typescript
// AVANT (5 secondes)
}, 5000);

// APRÈS (15 secondes)
}, 15000);
```

### **Solution 2 : Améliorer la Détection de Déconnexion**
```typescript
// Ajouter une vérification plus intelligente
setTimeout(() => {
    // Vérifier l'état ICE aussi
    const iceState = peerConnection.iceConnectionState;
    const connectionState = peerConnection.connectionState;
    
    console.log('[VoiceCall] États de connexion:', { connectionState, iceState });
    
    // Ne terminer que si vraiment déconnecté
    if (connectionState === 'disconnected' && 
        !['checking', 'connected', 'completed'].includes(iceState)) {
        console.log('[VoiceCall] Reconnexion échouée, fin de l\'appel');
        endCall();
    } else {
        console.log('[VoiceCall] Connexion en cours de récupération, attente...');
    }
}, 15000);
```

### **Solution 3 : Ajouter des Serveurs STUN Publics**
```typescript
// Dans createPeerConnection, améliorer la configuration
const rtcConfig: RTCConfiguration = {
    iceServers: [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun2.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' }
    ],
    iceTransportPolicy: 'all',
    bundlePolicy: 'max-bundle',
    rtcpMuxPolicy: 'require',
    iceCandidatePoolSize: 10,
    // Nouveaux paramètres pour la stabilité
    iceConnectionReceivingTimeout: 30000,
    iceBackupCandidatePairPingInterval: 25000
};
```

### **Solution 4 : Gestion des États ICE Plus Robuste**
```typescript
// Ajouter un gestionnaire d'événements ICE
peerConnection.oniceconnectionstatechange = () => {
    console.log('[VoiceCall] État ICE:', peerConnection.iceConnectionState);
    
    const iceState = peerConnection.iceConnectionState;
    
    // Ne pas terminer pour des états temporaires
    if (iceState === 'failed') {
        console.log('[VoiceCall] ICE failed, tentative de redémarrage...');
        // Tentative de redémarrage ICE
        peerConnection.restartIce();
    } else if (iceState === 'disconnected') {
        console.log('[VoiceCall] ICE disconnected, attente de reconnexion...');
        // Attendre plus longtemps pour les déconnexions ICE
    }
};
```

## 🛠️ Implémentation Rapide

### **Patch Rapide - Fichier à Modifier : `src/hooks/useVoiceCall.ts`**

1. **Ligne 294 :** Changer `5000` en `15000`
2. **Ligne 160 :** Ajouter plus de serveurs STUN
3. **Ajouter une gestion ICE robuste**

### **Test de la Correction**
```bash
# 1. Arrêter le serveur
Ctrl+C

# 2. Appliquer les corrections (voir ci-dessous)
# 3. Redémarrer
npm run dev

# 4. Tester avec deux onglets
# 5. Passer un appel et attendre 10-20 secondes
# 6. Vérifier qu'il ne se déconnecte plus automatiquement
```

## 🎯 Diagnostic des Logs

### **Logs Normaux (OK) :**
```
[VoiceCall] État de connexion: connected
[VoiceCall] Stream distant reçu
[VoiceCall] Audio distant démarré avec succès
```

### **Logs Problématiques (PROBLÈME) :**
```
[VoiceCall] Connexion déconnectée, attente de reconnexion...
[VoiceCall] Reconnexion échouée, fin de l'appel  ← TROP RAPIDE!
```

### **Logs Attendus Après Correction :**
```
[VoiceCall] Connexion déconnectée, attente de reconnexion...
[VoiceCall] États de connexion: {connectionState: "connected", iceState: "connected"}
[VoiceCall] Connexion en cours de récupération, attente...
```

## 🚨 Actions Immédiates

1. **Appliquer le patch de timeout** (15 secondes au lieu de 5)
2. **Ajouter plus de serveurs STUN**
3. **Améliorer la détection de déconnexion**
4. **Tester avec des appels de 1-2 minutes**

## 📊 Métriques de Succès

- ✅ Appels durent plus de 30 secondes sans déconnexion
- ✅ Reconnexions automatiques réussies
- ✅ Logs montrent "récupération" au lieu de "fin d'appel"
- ✅ Interface reste stable pendant les micro-déconnexions

---

**🔧 Le problème principal est le timeout trop court (5s) qui termine prématurément les appels lors de micro-déconnexions réseau normales.**
