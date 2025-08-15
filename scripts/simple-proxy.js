const http = require('http');
const httpProxy = require('http-proxy');

const proxy = httpProxy.createProxyServer();
const PORT = 8080;

// Gestion des erreurs pour éviter les crashes
proxy.on('error', (err, req, res) => {
    console.log('Erreur proxy:', err.message);
    if (res && !res.headersSent) {
        res.writeHead(502, { 'Content-Type': 'text/plain' });
        res.end('Service temporairement indisponible');
    }
});

// Gestion des WebSockets
const server = http.createServer((req, res) => {
    // Seules les requêtes Socket.io vont vers le serveur Socket.io
    if (req.url.startsWith('/socket.io')) {
        console.log(`[Proxy] Redirection Socket.io: ${req.url}`);
        proxy.web(req, res, {
            target: 'http://localhost:3011', // Socket.io server
            changeOrigin: true,
            timeout: 30000,
            ws: true // Activer le support WebSocket
        });
    } else {
        // Toutes les autres requêtes (y compris /api/* et les pages Next.js) vont au serveur Next.js
        console.log(`[Proxy] Redirection Next.js: ${req.url}`);
        proxy.web(req, res, {
            target: 'http://localhost:3010', // Next.js dev server
            changeOrigin: true,
            timeout: 30000
        });
    }
});

// Support WebSocket amélioré
server.on('upgrade', (req, socket, head) => {
    console.log('[Proxy] WebSocket upgrade demandé pour:', req.url);

    if (req.url.startsWith('/socket.io')) {
        console.log('[Proxy] Redirection WebSocket Socket.io -> ws://localhost:3011');
        proxy.ws(req, socket, head, {
            target: 'ws://localhost:3011',
            changeOrigin: true,
            timeout: 30000
        });
    } else if (req.url.startsWith('/_next/webpack-hmr')) {
        // HMR de Next.js en développement
        console.log('[Proxy] Redirection WebSocket HMR Next -> ws://localhost:3010');
        proxy.ws(req, socket, head, {
            target: 'ws://localhost:3010',
            changeOrigin: true,
            timeout: 30000
        });
    } else {
        console.log('[Proxy] WebSocket non géré pour:', req.url);
        socket.end();
    }
});

// Gestion des erreurs WebSocket
proxy.on('proxyReqWs', (proxyReq, req, socket) => {
    console.log('[Proxy] WebSocket proxy request:', req.url);
});

proxy.on('open', (proxySocket) => {
    console.log('[Proxy] WebSocket proxy ouvert');
});

proxy.on('close', (res, socket, head) => {
    console.log('[Proxy] WebSocket proxy fermé');
});

server.listen(PORT, () => {
    console.log(`[Proxy] Proxy démarré sur le port ${PORT}`);
    console.log(`[Proxy] Socket.io -> http://localhost:3011`);
    console.log(`[Proxy] Next.js -> http://localhost:3010`);
}); 