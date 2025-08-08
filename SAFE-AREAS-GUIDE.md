# Guide Safe Areas - Gestion des Overlays Navigateur

Ce guide explique comment gérer les overlays des navigateurs mobiles (barres d'outils, zones de navigation) pour s'assurer que tous les éléments de l'interface sont accessibles sans avoir besoin de faire défiler ou de passer en mode paysage.

## Problèmes résolus

- ✅ Zone de saisie cachée par le clavier virtuel
- ✅ Contenu masqué par la barre d'adresse mobile  
- ✅ Éléments inaccessibles à cause des overlays navigateur
- ✅ Gestion automatique du viewport dynamique
- ✅ Support des Safe Areas sur iOS/Android

## Composants disponibles

### `useSafeArea` Hook

Hook principal qui détecte automatiquement :
- L'état du clavier (ouvert/fermé)
- Les dimensions du viewport visuel
- Les safe area insets (zones sûres)

```tsx
import { useSafeArea } from '@/hooks/useSafeArea';

function MyComponent() {
  const { isKeyboardOpen, visualHeight, safeAreaInsets } = useSafeArea();
  
  return (
    <div style={{ 
      height: isKeyboardOpen ? `${visualHeight - 120}px` : '100vh' 
    }}>
      {/* Votre contenu */}
    </div>
  );
}
```

### `SafeAreaContainer`

Conteneur intelligent qui applique automatiquement les safe areas :

```tsx
import { SafeAreaContainer } from '@/components/ui/SafeAreaContainer';

// Toutes les safe areas activées
<SafeAreaContainer>
  {/* Contenu avec padding automatique pour toutes les zones sûres */}
</SafeAreaContainer>

// Safe areas sélectives
<SafeAreaContainer 
  enableTop={true}
  enableBottom={false}
  enableLeft={true}
  enableRight={true}
>
  {/* Contenu avec safe areas spécifiques */}
</SafeAreaContainer>
```

### `ChatInputSafeArea`

Composant spécialisé pour les zones de saisie qui s'ajuste automatiquement au clavier :

```tsx
import { ChatInputSafeArea } from '@/components/ui/SafeAreaContainer';

<ChatInputSafeArea>
  <input 
    type="text" 
    placeholder="Tapez votre message..." 
    className="w-full p-3 rounded-lg"
  />
</ChatInputSafeArea>
```

### `MessagesContainer`

Conteneur pour les messages qui s'adapte au clavier et aux safe areas :

```tsx
import { MessagesContainer } from '@/components/ui/SafeAreaContainer';

<MessagesContainer>
  <div className="space-y-4">
    {messages.map(message => (
      <div key={message.id} className="message-bubble">
        {message.content}
      </div>
    ))}
  </div>
</MessagesContainer>
```

## Classes CSS utilitaires

### Safe Areas
```css
.safe-area-top     /* padding-top avec safe area */
.safe-area-bottom  /* padding-bottom avec safe area */
.safe-area-left    /* padding-left avec safe area */
.safe-area-right   /* padding-right avec safe area */
.safe-area-x       /* padding horizontal avec safe areas */
.safe-area-y       /* padding vertical avec safe areas */
.safe-area-all     /* padding complet avec safe areas */
```

### Viewport dynamique
```css
.h-viewport        /* height: var(--viewport-height) */
.h-visual-viewport /* height: var(--visual-viewport-height) */
.h-chat-content    /* height: var(--chat-content-height) */
```

### États du clavier
```css
.keyboard-open     /* Appliqué quand le clavier est ouvert */
.keyboard-closed   /* Appliqué quand le clavier est fermé */
```

## Variables CSS disponibles

Le système expose automatiquement ces variables CSS :

```css
:root {
  /* Safe areas natives */
  --safe-area-inset-top: env(safe-area-inset-top);
  --safe-area-inset-bottom: env(safe-area-inset-bottom);
  --safe-area-inset-left: env(safe-area-inset-left);
  --safe-area-inset-right: env(safe-area-inset-right);
  
  /* Viewport dynamique */
  --viewport-height: 100vh;
  --visual-viewport-height: 100vh;
  --keyboard-height: 0px;
  --is-keyboard-open: 0;
  
  /* Dimensions de l'interface */
  --header-height: 60px;
  --input-height: 80px;
  --chat-content-height: calc(...);
}
```

## Exemple complet d'utilisation

```tsx
'use client';

import { SafeAreaContainer, ChatInputSafeArea, MessagesContainer } from '@/components/ui/SafeAreaContainer';
import { useSafeArea } from '@/hooks/useSafeArea';

export function ChatPage() {
  const { isKeyboardOpen } = useSafeArea();

  return (
    <SafeAreaContainer className="h-full flex flex-col">
      {/* Header */}
      <SafeAreaContainer 
        enableBottom={false}
        className="glass-header px-4 py-3"
      >
        <h1>Chat</h1>
      </SafeAreaContainer>

      {/* Messages */}
      <MessagesContainer>
        {messages.map(message => (
          <div key={message.id} className="message-bubble">
            {message.content}
          </div>
        ))}
      </MessagesContainer>

      {/* Input */}
      <ChatInputSafeArea>
        <input 
          type="text" 
          placeholder="Tapez votre message..." 
          className="w-full p-3 rounded-lg"
        />
      </ChatInputSafeArea>
    </SafeAreaContainer>
  );
}
```

## Configuration mobile dans le CSS

Le système s'active automatiquement sur mobile avec ces optimisations :

```css
@media (max-width: 768px) {
  html, body {
    height: var(--viewport-height);
    overflow: hidden;
    position: fixed;
    -webkit-text-size-adjust: 100%;
  }
  
  .messages-container {
    height: calc(var(--visual-viewport-height) - var(--header-height) - var(--input-height));
    -webkit-overflow-scrolling: touch;
    overscroll-behavior: contain;
  }
  
  .input-container.keyboard-open {
    position: absolute;
    bottom: 0;
  }
}
```

## Conseils d'utilisation

1. **Toujours utiliser SafeAreaContainer** pour le conteneur principal
2. **Utiliser ChatInputSafeArea** pour les zones de saisie  
3. **Utiliser MessagesContainer** pour les listes de messages
4. **Tester sur différents appareils** (iPhone avec encoche, Android avec barres)
5. **Éviter les positions fixed** sauf cas nécessaire
6. **Préférer les variables CSS** aux valeurs hardcodées

## Test et Debug

En mode développement, ajoutez cet indicateur pour voir les valeurs en temps réel :

```tsx
{process.env.NODE_ENV === 'development' && (
  <div className="fixed top-4 right-4 bg-black/80 text-white p-2 rounded text-xs z-50">
    <div>Viewport: {height}px</div>
    <div>Visual: {visualHeight}px</div>
    <div>Clavier: {isKeyboardOpen ? 'Ouvert' : 'Fermé'}</div>
  </div>
)}
```

Cela résout définitivement les problèmes d'accessibilité dus aux overlays des navigateurs mobiles !
