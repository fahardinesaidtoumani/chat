const { createServer } = require('http')
const next = require('next')

const dev = process.env.NODE_ENV !== 'production'
const hostname = 'localhost'
const port = process.env.PORT || 3010

// Créer l'app Next.js
const app = next({ dev, hostname, port })
const handle = app.getRequestHandler()

console.log('Démarrage de l\'application...')

app.prepare().then(() => {
  // Créer le serveur HTTP simple
  const httpServer = createServer(async (req, res) => {
    try {
      await handle(req, res)
    } catch (err) {
      console.error('Error occurred handling', req.url, err)
      res.statusCode = 500
      res.end('internal server error')
    }
  })

  // Démarrer le serveur
  httpServer
    .once('error', (err) => {
      console.error(err)
      process.exit(1)
    })
    .listen(port, () => {
      console.log(`🚀 Serveur Chat FhrCreate démarré sur http://localhost:${port}`)
      console.log(`📱 Interface accessible sur http://localhost:${port}`)
      console.log('✅ Socket.io sera configuré plus tard')
    })
})