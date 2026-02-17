const CACHE_NAME = 'voicecare-v1';
const ASSETS_TO_CACHE = [
    '/',
    '/chat',
    '/dashboard',
    '/history',
    '/manifest.json',
];

// 서비스 워커 설치
self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            return cache.addAll(ASSETS_TO_CACHE);
        })
    );
    self.skipWaiting();
});

// 활성화 — 이전 캐시 정리
self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((keys) =>
            Promise.all(keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)))
        )
    );
    self.clients.claim();
});

// 네트워크 요청 — 네트워크 우선, 실패 시 캐시
self.addEventListener('fetch', (event) => {
    // API 요청은 항상 네트워크
    if (event.request.url.includes('/api/')) return;

    event.respondWith(
        fetch(event.request)
            .then((res) => {
                const clone = res.clone();
                caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
                return res;
            })
            .catch(() => caches.match(event.request))
    );
});

// 푸시 알림 수신
self.addEventListener('push', (event) => {
    const data = event.data?.json() || {};
    const title = data.title || '💚 음성케어';
    const body = data.body || '전화할 시간이에요! 터치해서 대화를 시작하세요.';

    event.waitUntil(
        self.registration.showNotification(title, {
            body,
            icon: '/icons/icon-192.png',
            badge: '/icons/icon-192.png',
            vibrate: [500, 200, 500, 200, 500],
            tag: 'voicecare-call',
            renotify: true,
            actions: [
                { action: 'call', title: '📞 전화 받기' },
                { action: 'later', title: '나중에' },
            ],
        })
    );
});

// 알림 클릭 처리
self.addEventListener('notificationclick', (event) => {
    event.notification.close();

    if (event.action === 'later') return;

    event.waitUntil(
        self.clients.matchAll({ type: 'window' }).then((clients) => {
            for (const client of clients) {
                if (client.url.includes('/') && 'focus' in client) {
                    return client.focus();
                }
            }
            return self.clients.openWindow('/');
        })
    );
});
