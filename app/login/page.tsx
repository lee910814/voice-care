'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Login() {
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, password }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || '로그인에 실패했습니다');
                return;
            }

            router.push('/');
            router.refresh();
        } catch {
            setError('서버 연결에 실패했습니다');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-container">
            <div className="auth-card">
                <div style={{ textAlign: 'center', marginBottom: '12px' }}>
                    <span style={{ fontSize: '64px' }}>💚</span>
                </div>
                <h1 className="auth-title">음성케어 로그인</h1>
                <p className="auth-subtitle">전화번호와 비밀번호를 입력해 주세요</p>

                <form onSubmit={handleSubmit}>
                    <div className="form-group">
                        <label className="form-label" htmlFor="phone">
                            📱 전화번호
                        </label>
                        <input
                            id="phone"
                            type="tel"
                            className="input"
                            placeholder="010-1234-5678"
                            value={phone}
                            onChange={(e) => setPhone(e.target.value)}
                            required
                            autoComplete="tel"
                            style={{ fontSize: 'var(--font-size-lg)' }}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="password">
                            🔒 비밀번호
                        </label>
                        <input
                            id="password"
                            type="password"
                            className="input"
                            placeholder="비밀번호를 입력하세요"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            autoComplete="current-password"
                            style={{ fontSize: 'var(--font-size-lg)' }}
                        />
                    </div>

                    {error && (
                        <p className="form-error" style={{ marginBottom: '16px', textAlign: 'center' }}>
                            ❌ {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary btn-lg"
                        style={{ width: '100%', marginBottom: '16px' }}
                        disabled={loading}
                    >
                        {loading ? '로그인 중...' : '로그인'}
                    </button>
                </form>

                <div style={{ textAlign: 'center' }}>
                    <p style={{ color: 'var(--color-text-light)', fontSize: 'var(--font-size-sm)' }}>
                        아직 계정이 없으신가요?
                    </p>
                    <Link
                        href="/signup"
                        className="btn btn-outline"
                        style={{ width: '100%', marginTop: '12px' }}
                    >
                        회원가입
                    </Link>
                </div>
            </div>
        </div>
    );
}
