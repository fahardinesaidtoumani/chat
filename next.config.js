// filepath: next.config.js
const { i18n } = require('./next-i18next.config');
/** @type {import('next').NextConfig} */
const nextConfig = {
  i18n,
  allowedDevOrigins: [
    'chatv2.fsaidtoumani.live',
    'http://localhost:3010'
  ],
  reactStrictMode: true,
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  devIndicators: false,

  // Améliorer le hot reload en développement
  ...(process.env.NODE_ENV === 'development' && {
    experimental: {
      // Turbopack pour un hot reload plus rapide
      turbo: {
        rules: {
          '*.scss': {
            loaders: ['sass-loader'],
            as: '*.css',
          },
        },
      },
    },
    webpack: (config, { dev }) => {
      if (dev) {
        // Désactiver le cache webpack en développement
        config.cache = false;
        // Améliorer la détection des changements de fichiers
        config.watchOptions = {
          poll: 1000,
          aggregateTimeout: 300,
        };
      }
      return config;
    },
  }),

  // Configuration des headers pour le cache busting
  async headers() {
    const isDev = process.env.NODE_ENV === 'development'

    return [
      {
        // Appliquer aux pages principales
        source: '/(.*)',
        headers: isDev ? [
          // En développement : pas de cache du tout
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Pragma',
            value: 'no-cache',
          },
          {
            key: 'Expires',
            value: '0',
          },
          {
            key: 'X-Cache-Status',
            value: 'DEV-BYPASS',
          },
        ] : [
          // En production : cache normal
          {
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate',
          },
          {
            key: 'X-Cache-Status',
            value: 'BYPASS',
          },
        ],
      },
      {
        // Configuration spéciale pour les assets statiques Next.js
        source: '/_next/static/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: isDev
              ? 'no-cache, no-store, must-revalidate'
              : 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Service Worker - jamais de cache
        source: '/sw.js',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
          {
            key: 'Pragma',
            value: 'no-cache',
          },
          {
            key: 'Expires',
            value: '0',
          },
        ],
      },
      {
        // API routes - pas de cache
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
    ];
  },

  // CONFIGURATION REWRITES SUPPRIMÉE - Le proxy s'occupe maintenant du routage
  // async rewrites() {
  //   return [
  //     {
  //       source: '/api/:path*',
  //       destination: 'http://localhost:3011/:path*', // Port du serveur socket
  //     },
  //   ];
  // },
};

module.exports = nextConfig;