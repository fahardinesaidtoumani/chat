'use client';

import React, { createContext, useContext, ReactNode } from 'react';
import { useVoiceCall as useVoiceCallHook } from '@/hooks/useVoiceCall';

// Type pour le contexte - tous les éléments exportés par useVoiceCall
type VoiceCallContextType = ReturnType<typeof useVoiceCallHook> | null;

// Créer le contexte
const VoiceCallContext = createContext<VoiceCallContextType>(null);

// Provider qui encapsule le hook useVoiceCall
interface VoiceCallProviderProps {
  children: ReactNode;
}

export function VoiceCallProvider({ children }: VoiceCallProviderProps) {
  // Une seule instance du hook useVoiceCall pour toute l'application
  const voiceCallHook = useVoiceCallHook();

  return (
    <VoiceCallContext.Provider value={voiceCallHook}>
      {children}
    </VoiceCallContext.Provider>
  );
}

// Hook personnalisé pour utiliser le contexte
export function useVoiceCall() {
  const context = useContext(VoiceCallContext);

  if (!context) {
    throw new Error('useVoiceCall must be used within a VoiceCallProvider');
  }

  return context;
}

// Export du hook original renommé pour usage interne
export { useVoiceCallHook as _useVoiceCallHook };
