# 🚀 Guide de Déploiement - Chat FhrCreate

## 🌐 Configuration pour chat.fsaidtoumani.live

### **1. Variables d'Environnement de Production**

```bash
# .env.production
NODE_ENV=production
WEBAUTHN_ORIGIN=https://chat.fsaidtoumani.live
WEBAUTHN_RP_ID=chat.fsaidtoumani.live
WEBAUTHN_RP_NAME="Chat FhrCreate"
NEXTAUTH_URL=https://chat.fsaidtoumani.live
DATABASE_URL=postgresql://username:password@host:5432/chatv2
REDIS_URL=redis://host:6379
NEXTAUTH_SECRET=votre_secret_32_caracteres_minimum
```

### **2. Certificat SSL/HTTPS Requis**

WebAuthn nécessite HTTPS. Options :

**Option A : Cloudflare (Recommandé)**
```bash
# DNS : chat.fsaidtoumani.live → votre_serveur_ip
# SSL : Full (strict) dans Cloudflare
# Page Rules : Always Use HTTPS
```

**Option B : Let's Encrypt**
```bash
sudo apt install certbot
sudo certbot --nginx -d chat.fsaidtoumani.live
```

**Option C : Reverse Proxy Nginx**
```nginx
server {
    listen 443 ssl http2;
    server_name chat.fsaidtoumani.live;
    
    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    
    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
    
    # WebSocket support pour Socket.io
    location /api/socket.io/ {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
        proxy_set_header Host $host;
    }
}
```

### **3. Base de Données PostgreSQL**

**Installation :**
```bash
sudo apt install postgresql postgresql-contrib
sudo -u postgres createuser --interactive chatv2
sudo -u postgres createdb chatv2 -O chatv2
```

**Configuration :**
```bash
# Créer .env.production avec la bonne DATABASE_URL
cp .env.example .env.production

# Générer et appliquer le schéma
npx prisma generate
npx prisma db push
```

### **4. Redis (Optionnel mais Recommandé)**

```bash
sudo apt install redis-server
sudo systemctl enable redis-server
sudo systemctl start redis-server
```

### **5. Génération des Clés VAPID (Notifications Push)**

```bash
npx web-push generate-vapid-keys

# Ajouter à .env.production :
# VAPID_PUBLIC_KEY=REDACTED_IN_GIT_HISTORYSTORY
# VAPID_PRIVATE_KEY=REDACTED_IN_GIT_HISTORYSTORY
# VAPID_EMAIL=mailto:fsaid.toumani@gmail.com
```

### **6. Build et Déploiement**

```bash
# Sur le serveur
git clone votre_repo chat-v2
cd chat-v2
npm install
npm run build

# Lancer en production
npm start
```

### **7. Process Manager (PM2)**

```bash
npm install -g pm2

# ecosystem.config.js
module.exports = {
  apps: [{
    name: 'chat-v2',
    script: 'server.js',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    },
    instances: 'max',
    exec_mode: 'cluster',
    max_memory_restart: '1G'
  }]
}

# Démarrer
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

## 🔧 Vérifications Post-Déploiement

### **Test WebAuthn**
```bash
# Accéder à https://chat.fsaidtoumani.live
# Vérifier que l'inscription WebAuthn fonctionne
# Tester Face ID/Touch ID/Windows Hello
```

### **Test Socket.io**
```bash
# Ouvrir les DevTools
# Network → WS → Vérifier la connexion WebSocket
# Console → Pas d'erreurs CORS
```

### **Test PWA**
```bash
# Chrome mobile → Menu → "Ajouter à l'écran d'accueil"
# Vérifier l'installation
# Tester les notifications
```

## 🔍 Monitoring et Logs

### **Logs Application**
```bash
pm2 logs chat-v2
pm2 monit
```

### **Logs Nginx**
```bash
tail -f /var/log/nginx/access.log
tail -f /var/log/nginx/error.log
```

### **Logs Base de Données**
```bash
sudo tail -f /var/log/postgresql/postgresql-*-main.log
```

## 🚨 Troubleshooting

### **Erreur WebAuthn "SecurityError"**
```
Cause : HTTPS mal configuré ou domaine incorrect
Solution : Vérifier WEBAUTHN_ORIGIN et certificat SSL
```

### **Socket.io ne se connecte pas**
```
Cause : CORS ou proxy mal configuré
Solution : Vérifier nginx.conf et variables d'environnement
```

### **PWA ne s'installe pas**
```
Cause : Service Worker ou manifest.json inaccessible
Solution : Vérifier /manifest.json et /sw.js en HTTPS
```

## 📈 Optimisations Production

### **CDN et Cache**
```bash
# Cloudflare : Browser Cache TTL = 1 month pour /static/
# Edge Cache TTL = 2 hours pour /api/
```

### **Compression**
```nginx
gzip on;
gzip_types text/plain text/css application/json application/javascript;
```

### **Sécurité**
```nginx
add_header X-Frame-Options DENY;
add_header X-Content-Type-Options nosniff;
add_header X-XSS-Protection "1; mode=block";
add_header Strict-Transport-Security "max-age=31536000; includeSubDomains";
```

## ✅ Checklist de Déploiement

- [ ] Domaine configuré : chat.fsaidtoumani.live
- [ ] Certificat SSL valide
- [ ] Variables d'environnement configurées
- [ ] Base de données PostgreSQL créée
- [ ] Redis installé et configuré
- [ ] Clés VAPID générées
- [ ] Build de production testé
- [ ] PM2 configuré
- [ ] Nginx/reverse proxy configuré
- [ ] WebAuthn testé en production
- [ ] Socket.io connecté
- [ ] PWA installable
- [ ] Notifications push fonctionnelles
- [ ] Monitoring activé

## 🎯 Performance Attendue

- **Time to First Byte** : < 200ms
- **First Contentful Paint** : < 1.5s
- **WebSocket Latency** : < 50ms
- **PWA Install** : 1 clic
- **WebAuthn Auth** : < 2s

**Votre messagerie moderne est prête pour la production ! 🚀**