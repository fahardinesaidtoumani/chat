import { create } from 'zustand'
import { devtools, persist } from 'zustand/middleware'
import type { AuthStore, User } from '@/types'

export const useAuthStore = create<AuthStore>()(
  devtools(
    persist(
      (set) => ({
        user: null,
        isAuthenticated: false,
        isLoading: false,

        login: async (user: User) => {
          set({ isLoading: true })

          try {
            // L'authentification WebAuthn a déjà été vérifiée par /api/auth/webauthn/authenticate/verify
            // On reçoit directement les informations utilisateur de l'API
            set({
              user: {
                ...user,
                lastSeen: new Date(user.lastSeen),
                createdAt: new Date(user.createdAt),
                updatedAt: new Date(user.updatedAt)
              },
              isAuthenticated: true,
              isLoading: false
            })

            // Stocker l'ID utilisateur dans localStorage pour les requêtes API
            if (user.id) {
              localStorage.setItem('userId', user.id)

              // Marquer que l'utilisateur vient de se connecter pour le prompt de notification
              sessionStorage.setItem('just-logged-in', 'true')
            }
          } catch (error) {
            console.error('Erreur lors de la connexion:', error)
            set({ isLoading: false })
            throw error
          }
        },

        register: async (username: string, credential: PublicKeyCredential) => {
          set({ isLoading: true })

          try {
            // Appel API pour créer un nouveau compte avec WebAuthn
            const response = await fetch('/api/auth/register', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({
                username,
                credential: {
                  id: credential.id,
                  rawId: Array.from(new Uint8Array(credential.rawId)),
                  response: {
                    attestationObject: Array.from(
                      new Uint8Array((credential.response as AuthenticatorAttestationResponse).attestationObject)
                    ),
                    clientDataJSON: Array.from(
                      new Uint8Array(credential.response.clientDataJSON)
                    ),
                  },
                  type: credential.type,
                },
              }),
            })

            if (!response.ok) {
              throw new Error('Échec de l\'inscription')
            }

            const { user } = await response.json()

            set({
              user,
              isAuthenticated: true,
              isLoading: false
            })

            // Stocker l'ID utilisateur dans localStorage pour les requêtes API
            if (user.id) {
              localStorage.setItem('userId', user.id)

              // Marquer que l'utilisateur vient de s'inscrire pour le prompt de notification
              sessionStorage.setItem('just-logged-in', 'true')
            }
          } catch (error) {
            console.error('Erreur lors de l\'inscription:', error)
            set({ isLoading: false })
            throw error
          }
        },

        logout: () => {
          // Supprimer l'ID utilisateur du localStorage
          localStorage.removeItem('userId')

          set({
            user: null,
            isAuthenticated: false,
            isLoading: false
          })

          // Supprimer la session côté serveur
          fetch('/api/auth/logout', { method: 'POST' })
        },

        setUser: (user: any) => {
          set({
            user,
            isAuthenticated: true,
            isLoading: false
          })

          // Stocker l'ID utilisateur dans localStorage pour les requêtes API
          if (user.id) {
            localStorage.setItem('userId', user.id)

            // Pour setUser, ne pas activer just-logged-in car cela pourrait être une restauration de session
            // et non une nouvelle connexion
          }
        },
      }),
      {
        name: 'auth-storage',
        partialize: (state) => ({
          user: state.user,
          isAuthenticated: state.isAuthenticated,
        }),
      }
    ),
    {
      name: 'auth-store',
    }
  )
)