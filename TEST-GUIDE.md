# 🧪 Guide de Test - Chat FhrCreate

## 🎯 **Tests Fonctionnels Complets**

### **Phase 1 : Vérification Basique** ✅

#### **1.1 Test de Connexion**
```bash
# Vérifier que l'app tourne
netstat -tlnp | grep 3010

# Tester la réponse HTTP
curl -I http://localhost:3010

# Voir les logs en temps réel
pm2 logs chat-v2  # Si utilisant PM2
# ou
journalctl -f -u chat-v2  # Si service systemd
```

#### **1.2 Test Interface Web**
1. **Ouvrir** : `http://localhost:3010`
2. **Vérifier** : Page d'authentification s'affiche
3. **Vérifier** : Design responsive (redimensionner la fenêtre)
4. **Vérifier** : Pas d'erreurs dans Console Développeur (F12)

---

### **Phase 2 : Test Authentification WebAuthn** 🔐

#### **2.1 Prérequis**
- ✅ **HTTPS obligatoire** (WebAuthn ne fonctionne qu'en HTTPS)
- ✅ **Navigateur compatible** : Chrome 67+, Firefox 60+, Safari 14+
- ✅ **Appareil compatible** : 
  - 📱 Mobile avec Face ID/Touch ID
  - 💻 PC avec Windows Hello
  - 🔑 Clé de sécurité physique (YubiKey, etc.)

#### **2.2 Test Inscription**
1. **Cliquer** "S'inscrire"
2. **Saisir** un nom d'utilisateur (ex: "TestUser")
3. **Cliquer** "S'inscrire avec Face ID/Touch ID"
4. **Suivre** la procédure biométrique de votre appareil
5. **Vérifier** : Redirection vers l'interface de chat
6. **Vérifier** : ID court généré (ex: @B9SmHdSs)

#### **2.3 Test Connexion**
1. **Se déconnecter** (menu utilisateur → Déconnexion)
2. **Cliquer** "Se connecter"
3. **Saisir** nom d'utilisateur OU ID court
4. **Cliquer** "Se connecter avec Face ID/Touch ID"
5. **Vérifier** : Connexion automatique

---

### **Phase 3 : Test Interface Chat** 💬

#### **3.1 Test Layout Responsive**
- **Desktop** : Sidebar + zone de chat côte à côte
- **Mobile** : Sidebar en overlay + bouton hamburger
- **Tablet** : Adaptation automatique selon orientation

#### **3.2 Test Composants UI**
- ✅ **Avatar utilisateur** avec initiales
- ✅ **Menu utilisateur** (paramètres, déconnexion)
- ✅ **Statut de connexion** (en ligne/hors ligne)
- ✅ **Liste des conversations** (vide au début)
- ✅ **Bouton "Nouvelle conversation"**

---

### **Phase 4 : Test Socket.io Temps Réel** 🔄

#### **4.1 Test Connexion WebSocket**
1. **Ouvrir** DevTools (F12) → Network → WS
2. **Vérifier** : Connexion WebSocket établie
3. **Vérifier** : Pas d'erreurs CORS
4. **Vérifier** : Statut "En ligne" affiché

#### **4.2 Test Multi-onglets**
1. **Ouvrir** 2 onglets avec l'app
2. **Se connecter** avec 2 comptes différents
3. **Vérifier** : Statuts en ligne synchronisés

---

### **Phase 5 : Test PWA** 📱

#### **5.1 Test Installation Mobile**
1. **Chrome Mobile** → Menu (⋮) → "Ajouter à l'écran d'accueil"
2. **Vérifier** : Icône ajoutée sur l'écran d'accueil
3. **Lancer** l'app installée
4. **Vérifier** : Pas de barre d'adresse (mode standalone)

#### **5.2 Test Service Worker**
1. **DevTools** → Application → Service Workers
2. **Vérifier** : Service Worker activé
3. **Test hors ligne** : 
   - Désactiver le réseau
   - Recharger la page
   - Vérifier : Page fonctionne toujours

#### **5.3 Test Notifications Push**
1. **Accepter** les notifications dans le navigateur
2. **Minimiser** l'app
3. **Vérifier** : Réception des notifications (à implémenter)

---

## 🛠 **Tests Techniques Avancés**

### **Test 1 : Performance**
```bash
# Lighthouse audit
npx lighthouse http://localhost:3010 --view

# Temps de chargement
curl -w "%{time_total}" -o /dev/null -s http://localhost:3010
```

### **Test 2 : Sécurité**
```bash
# Headers de sécurité
curl -I http://localhost:3010 | grep -E "(X-|Content-Security|Strict-Transport)"

# Test SSL (si HTTPS)
openssl s_client -connect chat.fsaidtoumani.live:443 -servername chat.fsaidtoumani.live
```

### **Test 3 : API Routes**
```bash
# Test endpoints WebAuthn
curl -X POST http://localhost:3010/api/auth/webauthn/register/begin \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser"}'

# Test Socket.io endpoint
curl http://localhost:3010/socket.io/
```

---

## 🐛 **Debugging & Logs**

### **Logs Application**
```bash
# Logs Next.js
tail -f .next/logs/*.log

# Logs serveur custom
tail -f server.log

# Logs npm/console
npm run dev  # Mode verbeux
```

### **Logs Navigateur**
- **Console** : Erreurs JavaScript
- **Network** : Requêtes API et WebSocket
- **Application** : Service Worker et stockage local
- **Security** : Problèmes WebAuthn

---

## ✅ **Checklist de Tests**

### **Tests Basiques**
- [ ] App démarre sur port 3010
- [ ] Interface se charge sans erreur
- [ ] Design responsive fonctionne
- [ ] Pas d'erreurs console

### **Tests WebAuthn**
- [ ] Inscription avec biométrie
- [ ] Connexion avec biométrie
- [ ] Gestion d'erreurs d'auth
- [ ] Déconnexion propre

### **Tests PWA**
- [ ] Installation mobile
- [ ] Mode standalone
- [ ] Service Worker actif
- [ ] Fonctionnement hors ligne

### **Tests Socket.io**
- [ ] Connexion WebSocket
- [ ] Statuts temps réel
- [ ] Pas d'erreurs CORS
- [ ] Reconnexion automatique

---

## 🚀 **Prochains Tests (Futures Fonctionnalités)**

### **Quand Messages Implémentés**
- [ ] Envoi de messages
- [ ] Réception temps réel
- [ ] Statuts (✓ ✓✓ ✓✓ bleu)
- [ ] Indicateurs "en train d'écrire"

### **Quand Chat Vocal Ajouté**
- [ ] Enregistrement audio
- [ ] Lecture messages vocaux
- [ ] Appels vocaux WebRTC
- [ ] Qualité audio

---

## 📞 **Support Debug**

En cas de problème :

1. **Vérifier les logs** serveur et navigateur
2. **Tester en mode incognito** (cache propre)
3. **Vérifier les ports** et pare-feu
4. **Tester avec différents navigateurs**
5. **Consulter la documentation** WebAuthn/PWA

**Votre Chat FhrCreate est prêt pour les tests ! 🎉**