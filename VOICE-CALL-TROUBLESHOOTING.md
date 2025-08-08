    # 🔧 Guide de Dépannage - Problème Audio

## 🎯 Problème Identifié
**"Je n'entends pas l'autre personne lors des appels"**

## 🔍 Causes Possibles et Solutions

### 1. **Audio Unidirectionnel (Cas Spécifique)** 🔄
**Symptôme :** L'appelant peut être entendu par le destinataire, mais le destinataire ne peut pas être entendu par l'appelant

**Cause :** Le stream local du destinataire n'est pas correctement ajouté à la connexion WebRTC

**Solutions :**
- ✅ Vérifier dans la console : `[VoiceCall] Stream local du destinataire` 
- ✅ S'assurer que les permissions microphone sont accordées AVANT d'accepter l'appel
- ✅ Vérifier dans la console que le stream est ajouté à la connexion peer : `[VoiceCall] Ajout de la track audio à la connexion peer`
- ✅ Accepter l'appel après avoir cliqué quelque part sur la page
- ✅ Redémarrer l'appel si le problème persiste

### 2. **Autoplay Audio Bloqué par le Navigateur** ⚠️
**Symptôme :** Le stream arrive mais aucun son n'est audible

**Solution :**
```javascript
// Vérifier dans la console du navigateur :
// 1. Ouvrir F12 → Console
// 2. Chercher les messages "[VoiceCall] Audio distant démarré avec succès"
// 3. Si vous voyez "NotAllowedError", c'est un blocage autoplay
```

**Actions :**
- ✅ Autoriser l'autoplay pour votre site dans Chrome/Firefox
- ✅ Cliquer quelque part sur la page avant de passer un appel
- ✅ Vérifier les paramètres du navigateur

### 2. **Permissions Microphone Non Accordées** 🎤
**Symptôme :** L'appel se connecte mais aucun audio

**Solution :**
- ✅ Vérifier l'icône micro dans la barre d'adresse du navigateur
- ✅ Cliquer sur le bouton "Test Audio" dans l'interface d'appel
- ✅ Recharger la page et autoriser le microphone

### 3. **Dispositifs Audio Incorrects** 🔊
**Symptôme :** Audio en sortie sur le mauvais dispositif

**Solution :**
- ✅ Cliquer sur le bouton haut-parleur pendant l'appel
- ✅ Vérifier les dispositifs détectés via le test audio
- ✅ Changer le dispositif par défaut dans les paramètres système

### 5. **Popup d'Appel Non Visible** 📱
**Symptôme :** L'interface d'appel (popup) n'apparaît pas pendant un appel

**Causes possibles :**
- État de l'appel incorrect (isCallActive = false)
- Composant VoiceCallPopup non rendu
- Problème de rendu React

**Solutions :**
- ✅ Vérifier la console : `[VoiceCallPopup] État actuel: {isCallActive: true}`
- ✅ Vérifier que le composant est rendu : `[VoiceCallPopup] Composant rendu`
- ✅ Rafraîchir la page et relancer l'appel
- ✅ Vérifier le composant parent qui contient VoiceCallPopup

## 🧪 Tests de Diagnostic

### **Test 1 : Vérification API**
```bash
cd /home/fahar/Chat/chat-v2
curl http://localhost:3010/api/voice-call/test
```
**Résultat attendu :** `"success": true`

### **Test 2 : Console Navigateur (Audio Bidirectionnel)**
1. Ouvrir F12 → Console dans les DEUX onglets
2. Passer un appel
3. Côté APPELANT, chercher les logs :
   - `[VoiceCall] Stream local de l'appelant: audio = 1 video = 0`
   - `[VoiceCall] Envoi de l'offre WebRTC`
   - `[VoiceCall] Ajout de la track audio à la connexion peer de l'appelant`
4. Côté DESTINATAIRE, chercher les logs :
   - `[VoiceCall] Stream local du destinataire: audio = 1 video = 0`
   - `[VoiceCall] Ajout de la track audio à la connexion peer`
5. Dans les DEUX onglets :
   - `[VoiceCall] Stream distant reçu`
   - `[VoiceCall] Audio distant démarré avec succès`

**🚨 Si un log manque :** Le stream audio n'est pas correctement configuré pour cette partie

### **Test 3 : Interface de Test**
1. Pendant un appel, cliquer sur l'icône ⚙️
2. Tester le microphone et haut-parleur
3. Vérifier les dispositifs détectés

### **Test 5 : Interface Popup**
1. Pendant un appel, vérifier dans la console:
   - `[VoiceCallPopup] Composant rendu`
   - `[VoiceCallPopup] État actuel: {isCallActive: true}`
2. Si ces logs sont présents mais le popup ne s'affiche pas:
   - Vérifier le CSS/styles du composant
   - Vérifier que le popup n'est pas masqué par d'autres éléments
   - Forcer un rechargement de la page et réessayer

## 🔧 Solutions Avancées

### **Forcer l'Autoplay Audio**
```javascript
// Dans la console du navigateur :
const audio = document.querySelector('audio');
if (audio) {
    audio.play().then(() => {
        console.log('Audio forcé avec succès');
    }).catch(err => {
        console.error('Erreur audio:', err);
    });
}
```

### **Vérifier les Streams WebRTC**
```javascript
// Dans la console pendant un appel :
const voiceCall = window.useVoiceCall?.(); // Si exposé
console.log('Current call:', voiceCall?.currentCall);
console.log('Remote stream:', voiceCall?.currentCall?.remoteStream);
```

### **Réinitialiser les Permissions**
1. Chrome : `chrome://settings/content/microphone`
2. Firefox : `about:permissions`
3. Supprimer les permissions pour localhost:3010
4. Recharger et réautoriser

## 🎯 Checklist de Vérification

- [ ] ✅ Le serveur tourne sur `http://localhost:3010`
- [ ] ✅ Deux utilisateurs sont connectés et en ligne
- [ ] ✅ Les permissions microphone sont accordées
- [ ] ✅ L'autoplay audio est autorisé
- [ ] ✅ Les dispositifs audio sont détectés
- [ ] ✅ Aucune erreur dans la console
- [ ] ✅ L'indicateur 🔊 apparaît pendant l'appel connecté

## 📞 Test Final

1. **Démarrer :** `npm run dev`
2. **Ouvrir :** Deux onglets sur `http://localhost:3010`
3. **Connecter :** Deux utilisateurs différents
4. **Appeler :** Cliquer sur 📞 depuis le premier
5. **Accepter :** Depuis le deuxième onglet
6. **Vérifier :** Indicateur 🔊 dans l'interface
7. **Parler :** Tester dans les deux sens

## 🚨 Si Ça Ne Fonctionne Toujours Pas

1. **Redémarrer complètement :** `Ctrl+C` puis `npm run dev`
2. **Vider le cache :** `Ctrl+Shift+R` dans le navigateur
3. **Essayer en navigation privée**
4. **Tester avec un autre navigateur**
5. **Vérifier que le port 3010 n'est pas bloqué**

---

**Le problème le plus fréquent est l'autoplay bloqué ! 🔇**
**Solution rapide : Autoriser l'autoplay pour localhost:3010 dans les paramètres du navigateur.**
