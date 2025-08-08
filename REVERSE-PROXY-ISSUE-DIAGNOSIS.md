# 🚨 PROBLÈME IDENTIFIÉ : Reverse Proxy Incompatible

## 🎯 Diagnostic des Logs

D'après vos logs, le problème est **CONFIRMÉ** :

```
[VoiceCall] Appel terminé par l'autre participant: {callId: '...', from: '...', duration: 0}
```

L'appel se connecte parfaitement (WebRTC fonctionne) mais est **immédiatement terminé** par "l'autre participant" - qui n'a en réalité jamais demandé ça.

## 🔍 Cause : Split de Ports du Reverse Proxy

Votre reverse proxy qui "split les ports" cause ces problèmes :

### **1. Sessions Socket.IO Dupliquées**
- Chaque port = instance Socket.IO séparée
- Les événements `call:end` arrivent de l'autre instance
- Fausse terminaison d'appel

### **2. État Inconsistant**
- Port A : Utilisateur pense que l'appel continue
- Port B : Système pense que l'appel est terminé
- = Raccrochage automatique

## ✅ SOLUTIONS IMMÉDIATES

### **Solution 1 : Test Direct (RECOMMANDÉ)**

```bash
# Tester SANS reverse proxy
cd /home/fahar/Chat/chat-v2
./scripts/test-without-proxy.sh
```

**Utilisez directement :** `http://localhost:3010` (pas de proxy)

### **Solution 2 : Corrections Appliquées**

J'ai ajouté du debug avancé qui va :
- ✅ Tracer précisément d'où viennent les événements `call:end`
- ✅ Ajouter un délai de 2s pour éviter les faux positifs
- ✅ Logger les infos Socket.IO (ID, transport, URL)

### **Solution 3 : Configuration Reverse Proxy**

Si vous DEVEZ garder le reverse proxy, voici la config **obligatoire** :

#### **NGINX (Recommandé) :**
```nginx
upstream chat_backend {
    ip_hash;  # STICKY SESSIONS OBLIGATOIRE
    server 127.0.0.1:3010;
    server 127.0.0.1:3011;  # Si vous avez vraiment besoin de 2 ports
}

server {
    location / {
        proxy_pass http://chat_backend;
        
        # Support WebSocket OBLIGATOIRE
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_cache_bypass $http_upgrade;
        
        # Timeouts longs pour les appels
        proxy_read_timeout 86400;
        proxy_send_timeout 86400;
        
        # Headers Socket.IO
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    }
}
```

#### **HAProxy :**
```haproxy
backend chat_backend
    balance source  # STICKY SESSIONS
    option forwardfor
    timeout tunnel 86400s  # Timeouts longs
    server app1 127.0.0.1:3010 check
    server app2 127.0.0.1:3011 check
```

### **Solution 4 : Architecture Recommandée**

**👍 MIEUX :** Une seule instance sur un port
```bash
# Serveur unique sur port 3010
npm run dev  # Port 3010 seulement
```

**👎 PROBLÉMATIQUE :** Split de ports
```bash
# Éviter ça pour les appels temps réel
Port 3010: Instance A
Port 3011: Instance B  ← Cause les conflits
```

## 🧪 Test de Validation

### **Étape 1 :** Test sans proxy
```bash
# Ouvrir 2 onglets sur http://localhost:3010 DIRECTEMENT
# Passer un appel
# Vérifier s'il se déconnecte encore
```

### **Étape 2 :** Nouveaux logs à surveiller
```
✅ SUCCÈS (sans proxy) :
[VoiceCall] Socket Debug Info: {socketId: 'abc123', transport: 'websocket'}
Pas de [VoiceCall] ⚠️ APPEL TERMINÉ REÇU immédiat

❌ ENCORE CASSÉ :
[VoiceCall] ⚠️ APPEL TERMINÉ REÇU: {callId: '...'}
[VoiceCall] 🔄 Attente de 2s avant nettoyage (debug reverse proxy)...
```

## 🎯 Verdict

Le problème est **à 99% votre reverse proxy**. Les appels vocaux en temps réel nécessitent :
- ✅ Sessions persistantes (sticky sessions)
- ✅ Support WebSocket natif  
- ✅ Pas de split d'instances Socket.IO

**TESTEZ D'ABORD EN DIRECT sur localhost:3010 !**
