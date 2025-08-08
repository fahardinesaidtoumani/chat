// Script pour vider le cache du Service Worker
console.log('🧹 Nettoyage du cache Service Worker...')

// Vider tous les caches
caches.keys().then(cacheNames => {
    return Promise.all(
        cacheNames.map(cacheName => {
            console.log('🗑️ Suppression du cache:', cacheName)
            return caches.delete(cacheName)
        })
    )
}).then(() => {
    console.log('✅ Cache vidé, rechargement de la page...')
    window.location.reload()
})

// Désenregistrer le service worker
if ('serviceWorker' in navigator) {
    navigator.serviceWorker.getRegistrations().then(registrations => {
        for (let registration of registrations) {
            console.log('🗑️ Désenregistrement SW:', registration.scope)
            registration.unregister()
        }
    })
}
