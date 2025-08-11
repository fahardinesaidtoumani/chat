#!/bin/bash

# Script d'installation pour l'application de chat sur Raspberry Pi
# Ce script est conçu pour une installation fraîche de Raspberry Pi OS (Debian-based).

echo "=================================================="
echo "=== Démarrage de l'installation pour Chat App ==="
echo "=================================================="

# Mettre à jour les paquets et installer les dépendances système
echo "[1/5] Mise à jour des paquets et installation des dépendances système..."
sudo apt-get update
sudo apt-get install -y git curl build-essential
echo "Dépendances système installées."

# Installer NVM (Node Version Manager)
echo "[2/5] Installation de NVM (Node Version Manager)..."
if [ -d "$HOME/.nvm" ]; then
  echo "NVM est déjà installé."
else
  curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.39.7/install.sh | bash
fi

# Charger NVM pour la session actuelle
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"

# S'assurer que NVM est bien chargé dans le .bashrc pour les futures sessions
if ! grep -q 'NVM_DIR' ~/.bashrc; then
  echo 'export NVM_DIR="$HOME/.nvm"' >> ~/.bashrc
  echo '[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"' >> ~/.bashrc
  echo '[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"' >> ~/.bashrc
  echo "NVM a été ajouté à votre .bashrc. Veuillez redémarrer votre terminal ou exécuter 'source ~/.bashrc'."
fi
echo "NVM installé."

# Installer la dernière version LTS de Node.js
echo "[3/5] Installation de Node.js (dernière version LTS)..."
nvm install --lts
nvm use --lts
nvm alias default 'lts/*'
echo "Node.js et npm installés."
echo "Version de Node : $(node -v)"
echo "Version de npm : $(npm -v)"

# Installer les dépendances du projet
echo "[4/5] Installation des dépendances du projet via npm..."
# Ce script suppose que vous l'exécutez depuis la racine du projet.
if [ -f "package.json" ]; then
  npm install
  echo "Dépendances du projet installées."
else
  echo "ERREUR : package.json non trouvé. Assurez-vous d'exécuter ce script depuis la racine du projet."
  exit 1
fi

# Instructions finales
echo "[5/5] Installation terminée !"
echo ""
echo "=================================================="
echo "=== Instructions pour démarrer l'application ==="
echo "=================================================="
echo "1. Pour que les commandes nvm et node soient disponibles, rechargez votre profil bash :"
echo "   source ~/.bashrc"
echo ""
echo "2. Pour démarrer l'application en mode développement complet, exécutez :"
echo "   npm run dev:full"
echo ""
echo "L'application devrait être accessible sur http://localhost:3000 (via le proxy)."
echo "=================================================="
