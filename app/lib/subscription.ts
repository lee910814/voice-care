// 구독 관련 유틸리티 — 자녀 전용 (시니어에게는 노출 안 됨)

const FREE_TRIAL_DAYS = 7;
const STORAGE_KEY = 'voicecare_subscription';

interface SubscriptionData {
    startDate: string; // ISO string
    plan: 'free' | 'basic' | 'premium';
    notifiedAt?: string;
}

export function getSubscription(): SubscriptionData {
    if (typeof window === 'undefined') {
        return { startDate: new Date().toISOString(), plan: 'free' };
    }
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
        return JSON.parse(saved);
    }
    // 첫 방문 — 무료 체험 시작
    const data: SubscriptionData = {
        startDate: new Date().toISOString(),
        plan: 'free',
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return data;
}

export function getTrialDaysLeft(): number {
    const sub = getSubscription();
    if (sub.plan !== 'free') return -1; // 유료 구독 중
    const start = new Date(sub.startDate);
    const now = new Date();
    const elapsed = Math.floor((now.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, FREE_TRIAL_DAYS - elapsed);
}

export function isTrialExpired(): boolean {
    return getTrialDaysLeft() === 0;
}

export function shouldShowPricingModal(): boolean {
    const sub = getSubscription();
    if (sub.plan !== 'free') return false; // 이미 유료 구독
    const daysLeft = getTrialDaysLeft();
    // 남은 일수가 3일 이하이거나, 만료되었을 때 표시
    if (daysLeft > 3) return false;
    // 마지막 알림으로부터 24시간 지났는지 확인
    if (sub.notifiedAt) {
        const lastNotified = new Date(sub.notifiedAt);
        const hoursSince = (Date.now() - lastNotified.getTime()) / (1000 * 60 * 60);
        if (hoursSince < 24) return false;
    }
    return true;
}

export function markPricingNotified(): void {
    const sub = getSubscription();
    sub.notifiedAt = new Date().toISOString();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sub));
}

export function getUserRole(): string | null {
    if (typeof window === 'undefined') return null;
    try {
        const cookie = document.cookie
            .split('; ')
            .find((c) => c.startsWith('user-info='));
        if (cookie) {
            const info = JSON.parse(decodeURIComponent(cookie.split('=')[1]));
            return info.role || null;
        }
    } catch {
        // ignore
    }
    return null;
}
