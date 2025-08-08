#!/bin/bash

# Démarrer le serveur Socket.io
node server.js &
SERVER_PID=$!

# Attendre que le port 3011 soit disponible
while ! nc -z localhost 3011; do
  sleep 0.1
done

# Démarrer les autres services
concurrently \
  "node scripts/simple-proxy.js" \
  "PORT=3010 npx next dev --turbo"

# Nettoyage
trap "kill $SERVER_PID" EXIT 