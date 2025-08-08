// Fonctions de débogage pour les notifications
// À utiliser dans la console du navigateur

// Afficher l'état actuel des notifications
console.log('État des notifications:', {
  support: 'Notification' in window,
  permission: 'Notification' in window ? Notification.permission : 'non supporté',
  localStorage: localStorage.getItem('notification-status'),
  sessionStorage: sessionStorage.getItem('notification-prompt-dismissed')
});

// Réinitialiser complètement les notifications
function resetNotifications() {
  localStorage.removeItem('notification-status');
  localStorage.removeItem('notification-preference');
  localStorage.removeItem('lastPromptTime');
  sessionStorage.removeItem('notification-prompt-dismissed');
  sessionStorage.removeItem('notification-preference');
  sessionStorage.removeItem('has-reconnected');
  console.log('Notifications réinitialisées');
  location.reload();
}

// Forcer l'affichage du prompt
function forcePrompt() {
  sessionStorage.removeItem('notification-prompt-dismissed');
  localStorage.removeItem('notification-status');
  window.dispatchEvent(new CustomEvent('force-notification-prompt'));
  console.log('Prompt forcé');
}

console.log('Utilisez resetNotifications() pour tout réinitialiser');
console.log('Utilisez forcePrompt() pour forcer l\'affichage du prompt');
