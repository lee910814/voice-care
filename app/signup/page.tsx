'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

export default function Signup() {
    const [name, setName] = useState('');
    const [phone, setPhone] = useState('');
    const [password, setPassword] = useState('');
    const [role, setRole] = useState<'senior' | 'child'>('senior');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError('');
        setLoading(true);

        try {
            const res = await fetch('/api/auth/signup', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ name, phone, password, role }),
            });

            const data = await res.json();

            if (!res.ok) {
                setError(data.error || '회원가입에 실패했습니다');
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
                <h1 className="auth-title">회원가입</h1>
                <p className="auth-subtitle">간단히 정보를 입력해 주세요</p>

                <form onSubmit={handleSubmit}>
                    {/* 역할 선택 */}
                    <div className="form-group">
                        <label className="form-label">👥 사용자 유형</label>
                        <div
                            style={{
                                display: 'grid',
                                gridTemplateColumns: '1fr 1fr',
                                gap: '12px',
                            }}
                        >
                            <button
                                type="button"
                                onClick={() => setRole('senior')}
                                className={`btn ${role === 'senior' ? 'btn-primary' : 'btn-outline'}`}
                                style={{
                                    flexDirection: 'column',
                                    paddingTop: '20px',
                                    paddingBottom: '20px',
                                }}
                            >
                                <span style={{ fontSize: '32px' }}>👴👵</span>
                                <span>시니어</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setRole('child')}
                                className={`btn ${role === 'child' ? 'btn-primary' : 'btn-outline'}`}
                                style={{
                                    flexDirection: 'column',
                                    paddingTop: '20px',
                                    paddingBottom: '20px',
                                }}
                            >
                                <span style={{ fontSize: '32px' }}>👨👩</span>
                                <span>자녀</span>
                            </button>
                        </div>
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="name">
                            ✏️ 이름
                        </label>
                        <input
                            id="name"
                            type="text"
                            className="input"
                            placeholder="이름을 입력하세요"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            required
                            autoComplete="name"
                            style={{ fontSize: 'var(--font-size-lg)' }}
                        />
                    </div>

                    <div className="form-group">
                        <label className="form-label" htmlFor="signup-phone">
                            📱 전화번호
                        </label>
                        <input
                            id="signup-phone"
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
                        <label className="form-label" htmlFor="signup-password">
                            🔒 비밀번호
                        </label>
                        <input
                            id="signup-password"
                            type="password"
                            className="input"
                            placeholder="비밀번호를 입력하세요"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            autoComplete="new-password"
                            minLength={4}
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
                        {loading ? '가입 중...' : '가입하기'}
                    </button>
                </form>

                <div style={{ textAlign: 'center' }}>
                    <p style={{ color: 'var(--color-text-light)', fontSize: 'var(--font-size-sm)' }}>
                        이미 계정이 있으신가요?
                    </p>
                    <Link
                        href="/login"
                        className="btn btn-outline"
                        style={{ width: '100%', marginTop: '12px' }}
                    >
                        로그인
                    </Link>
                </div>
            </div>
        </div>
    );
}
