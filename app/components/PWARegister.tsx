'use client';
import { useEffect } from 'react';

export default function PWARegister() {
    useEffect(() => {
        if (typeof window === 'undefined') return;
        if ('serviceWorker' in navigator) {
            navigator.serviceWorker
                .register('/sw.js')
                .then((reg) => {
                    console.log('서비스 워커 등록 완료:', reg.scope);

                    // 푸시 알림 권한 요청
                    if ('Notification' in window && Notification.permission === 'default') {
                        Notification.requestPermission().then((perm) => {
                            if (perm === 'granted') {
                                console.log('알림 권한 허용됨');
                                scheduleLocalNotification(reg);
                            }
                        });
                    } else if (Notification.permission === 'granted') {
                        scheduleLocalNotification(reg);
                    }
                })
                .catch((err) => console.log('서비스 워커 등록 실패:', err));
        }
    }, []);

    return null;
}

function scheduleLocalNotification(reg: ServiceWorkerRegistration) {
    const scheduledTime = localStorage.getItem('scheduledCallTime');
    if (!scheduledTime) return;

    const [h, m] = scheduledTime.split(':').map(Number);
    const now = new Date();
    const target = new Date();
    target.setHours(h, m, 0, 0);

    if (target <= now) {
        target.setDate(target.getDate() + 1);
    }

    const delay = target.getTime() - now.getTime();

    setTimeout(() => {
        reg.showNotification('💚 음성케어', {
            body: '전화할 시간이에요! 터치해서 대화를 시작하세요 😊',
            icon: '/icons/icon-192.svg',
            badge: '/icons/icon-192.svg',
            tag: 'voicecare-call',
        });
    }, delay);
}
