export const APP_CONFIG = {
  name: 'Unstable Archive',
  tagline: 'Every Unstable SMP video, indexed.',
  liveUrl: 'https://unstable-archive.netlify.app/',
  repo: { owner: 'Sernoprimem-Coder', name: 'Unstable-smp-videos' },
  storageKeys: {
    favorites: 'ua:favorites',
    history: 'ua:history',
    view: 'ua:view',
    settings: 'ua:settings',
    notes: 'ua:notes',
    installDismissed: 'ua:install-dismissed',
    sidebarOpen: 'ua:sidebar-open',
    bannerDismissed: 'ua:banner-dismissed',
    momentTimes: 'ua:moment-times',
    customMoments: 'ua:custom-moments',
    notify: 'ua:notify',
    notifyCreators: 'ua:notify-creators',
    seen: 'ua:seen',
  },
  // Real push (works with the app closed) goes through Firebase Cloud Messaging (free). Paste your Firebase web app settings and
  // the Web Push key (VAPID) here; all of these are public. Leave them empty to keep the simple mode (checks only while the app is open).
  // Setup steps: README > Push notifications.
  push: {
    firebase: {
      apiKey: 'AIzaSyDrIHvzKTELt3f5AuCfV37XjUZK3-tGvzw',
      authDomain: 'unstable-archi.firebaseapp.com',
      projectId: 'unstable-archi',
      messagingSenderId: '769964884065',
      appId: '1:769964884065:web:6c6d5012e8e06f780bea20',
    },
    vapidKey: 'BDludyuHQldIsBzqwYNCOgxyMyCV0StpXZCbraGE3rWWLVsGlwF3iuv4vBneBTtZIbhbWWYJojoByzwmCmiD0Yg',
  },
  pageSize: 24,
  // Set apiUrl to a verified MediaWiki api.php endpoint to enable live wiki lookups.
  wiki: { apiUrl: '', siteUrl: '' },
};
