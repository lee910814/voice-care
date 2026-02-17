'use client';
import { useState, useRef, useEffect } from 'react';

interface Message {
    id: number;
    role: 'user' | 'assistant';
    content: string;
    timestamp: Date;
}

export default function Chat() {
    const [messages, setMessages] = useState<Message[]>([
        {
            id: 0,
            role: 'assistant',
            content: '엄마(아버지)! 뭐 하고 계세요? 😊 오늘 하루 어떠셨어요?',
            timestamp: new Date(),
        },
    ]);
    const [input, setInput] = useState('');
    const [loading, setLoading] = useState(false);
    const [childName, setChildName] = useState('우리 자녀');
    const [showNameModal, setShowNameModal] = useState(false);
    const [tempName, setTempName] = useState('');
    const messagesEndRef = useRef<HTMLDivElement>(null);
    const inputRef = useRef<HTMLInputElement>(null);

    // 프로필 이미지 경로
    const profileImg = '/child-profile.png';

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages]);

    // 처음 방문 시 자녀 이름 입력
    useEffect(() => {
        const saved = localStorage.getItem('childName');
        if (saved) {
            setChildName(saved);
        } else {
            setShowNameModal(true);
        }
    }, []);

    const saveChildName = () => {
        if (tempName.trim()) {
            setChildName(tempName.trim());
            localStorage.setItem('childName', tempName.trim());
            setShowNameModal(false);
            // 첫 인사 업데이트
            setMessages([
                {
                    id: 0,
                    role: 'assistant',
                    content: `엄마(아버지)! ${tempName.trim()}이에요 😊 오늘 하루 어떠셨어요?`,
                    timestamp: new Date(),
                },
            ]);
        }
    };

    const sendMessage = async () => {
        if (!input.trim() || loading) return;

        const userMessage: Message = {
            id: Date.now(),
            role: 'user',
            content: input.trim(),
            timestamp: new Date(),
        };

        setMessages((prev) => [...prev, userMessage]);
        setInput('');
        setLoading(true);

        try {
            const history = messages.map((m) => ({
                role: m.role,
                content: m.content,
            }));

            const res = await fetch('/api/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    message: input.trim(),
                    history,
                    childName,
                }),
            });

            const data = await res.json();

            const aiMessage: Message = {
                id: Date.now() + 1,
                role: 'assistant',
                content: data.response || '앗 잠깐만요! 다시 보낼게요 ㅎㅎ',
                timestamp: new Date(),
            };

            setMessages((prev) => [...prev, aiMessage]);
        } catch {
            setMessages((prev) => [
                ...prev,
                {
                    id: Date.now() + 1,
                    role: 'assistant',
                    content: '앗 잠깐 연결이 안 돼요.. 다시 보내주세요! 😅',
                    timestamp: new Date(),
                },
            ]);
        } finally {
            setLoading(false);
            inputRef.current?.focus();
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const formatTime = (date: Date) => {
        return date.toLocaleTimeString('ko-KR', {
            hour: 'numeric',
            minute: '2-digit',
        });
    };

    return (
        <main
            style={{
                background: 'var(--color-bg)',
                minHeight: 'calc(100vh - 80px)',
                display: 'flex',
                flexDirection: 'column',
            }}
        >
            {/* 자녀 이름 입력 모달 */}
            {showNameModal && (
                <div
                    style={{
                        position: 'fixed',
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        background: 'rgba(0,0,0,0.5)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        zIndex: 1000,
                        padding: '24px',
                    }}
                >
                    <div
                        className="card"
                        style={{
                            maxWidth: '420px',
                            width: '100%',
                            textAlign: 'center',
                            padding: '40px',
                        }}
                    >
                        <p style={{ fontSize: '48px', marginBottom: '16px' }}>👨‍👩‍👧‍👦</p>
                        <h2
                            style={{
                                fontSize: 'var(--font-size-xl)',
                                fontWeight: 700,
                                marginBottom: '12px',
                            }}
                        >
                            자녀 이름 설정
                        </h2>
                        <p
                            style={{
                                color: 'var(--color-text-light)',
                                marginBottom: '24px',
                                fontSize: 'var(--font-size-sm)',
                            }}
                        >
                            대화할 자녀의 이름을 입력해 주세요
                        </p>
                        <input
                            type="text"
                            className="input"
                            placeholder="예: 민수, 지은"
                            value={tempName}
                            onChange={(e) => setTempName(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && saveChildName()}
                            style={{
                                fontSize: 'var(--font-size-lg)',
                                textAlign: 'center',
                                marginBottom: '16px',
                            }}
                            autoFocus
                        />
                        <button
                            className="btn btn-primary btn-lg"
                            style={{ width: '100%' }}
                            onClick={saveChildName}
                            disabled={!tempName.trim()}
                        >
                            확인
                        </button>
                    </div>
                </div>
            )}

            {/* 채팅 헤더 */}
            <div
                style={{
                    background: 'white',
                    padding: '16px 24px',
                    borderBottom: '1px solid var(--color-border)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '16px',
                }}
            >
                <div
                    style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '50%',
                        overflow: 'hidden',
                        border: '3px solid var(--color-primary)',
                        flexShrink: 0,
                    }}
                >
                    <img
                        src={profileImg}
                        alt={`${childName} 프로필`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        onError={(e) => {
                            (e.target as HTMLImageElement).src =
                                'data:image/svg+xml,' +
                                encodeURIComponent(
                                    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#E8F5E9" width="100" height="100"/><text x="50" y="65" text-anchor="middle" font-size="40">${childName.charAt(0)}</text></svg>`
                                );
                        }}
                    />
                </div>
                <div>
                    <p
                        style={{
                            fontSize: 'var(--font-size-lg)',
                            fontWeight: 700,
                        }}
                    >
                        {childName}
                    </p>
                    <p
                        style={{
                            fontSize: 'var(--font-size-sm)',
                            color: 'var(--color-primary)',
                        }}
                    >
                        🟢 대화 중
                    </p>
                </div>
                <button
                    onClick={() => {
                        setTempName(childName);
                        setShowNameModal(true);
                    }}
                    style={{
                        marginLeft: 'auto',
                        background: 'none',
                        border: 'none',
                        fontSize: 'var(--font-size-base)',
                        cursor: 'pointer',
                        padding: '8px',
                        borderRadius: '8px',
                        color: 'var(--color-text-light)',
                    }}
                    title="이름 변경"
                >
                    ⚙️
                </button>
            </div>

            {/* 메시지 영역 */}
            <div
                style={{
                    flex: 1,
                    overflowY: 'auto',
                    padding: '20px 24px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '16px',
                    maxWidth: '900px',
                    width: '100%',
                    margin: '0 auto',
                }}
            >
                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        style={{
                            display: 'flex',
                            flexDirection: msg.role === 'user' ? 'row-reverse' : 'row',
                            alignItems: 'flex-end',
                            gap: '10px',
                        }}
                    >
                        {/* 자녀 프로필 (assistant만) */}
                        {msg.role === 'assistant' && (
                            <div
                                style={{
                                    width: '44px',
                                    height: '44px',
                                    borderRadius: '50%',
                                    overflow: 'hidden',
                                    border: '2px solid var(--color-primary)',
                                    flexShrink: 0,
                                }}
                            >
                                <img
                                    src={profileImg}
                                    alt={childName}
                                    style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                    onError={(e) => {
                                        (e.target as HTMLImageElement).src =
                                            'data:image/svg+xml,' +
                                            encodeURIComponent(
                                                `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#E8F5E9" width="100" height="100"/><text x="50" y="65" text-anchor="middle" font-size="40">${childName.charAt(0)}</text></svg>`
                                            );
                                    }}
                                />
                            </div>
                        )}

                        <div
                            style={{
                                display: 'flex',
                                flexDirection: 'column',
                                alignItems: msg.role === 'user' ? 'flex-end' : 'flex-start',
                                maxWidth: '70%',
                            }}
                        >
                            {msg.role === 'assistant' && (
                                <span
                                    style={{
                                        fontSize: '14px',
                                        color: 'var(--color-text-light)',
                                        marginBottom: '4px',
                                        marginLeft: '4px',
                                    }}
                                >
                                    {childName}
                                </span>
                            )}
                            <div
                                style={{
                                    padding: '14px 20px',
                                    borderRadius: msg.role === 'user' ? '20px 20px 4px 20px' : '20px 20px 20px 4px',
                                    background:
                                        msg.role === 'user'
                                            ? 'var(--color-primary)'
                                            : 'white',
                                    color: msg.role === 'user' ? 'white' : 'var(--color-text)',
                                    fontSize: 'var(--font-size-base)',
                                    lineHeight: 1.7,
                                    boxShadow: '0 1px 4px rgba(0,0,0,0.06)',
                                    border:
                                        msg.role === 'assistant'
                                            ? '1px solid var(--color-border)'
                                            : 'none',
                                }}
                            >
                                {msg.content}
                            </div>
                            <span
                                style={{
                                    fontSize: '13px',
                                    color: 'var(--color-text-light)',
                                    marginTop: '4px',
                                    padding: '0 4px',
                                }}
                            >
                                {formatTime(msg.timestamp)}
                            </span>
                        </div>
                    </div>
                ))}

                {/* 타이핑 인디케이터 */}
                {loading && (
                    <div style={{ display: 'flex', alignItems: 'flex-end', gap: '10px' }}>
                        <div
                            style={{
                                width: '44px',
                                height: '44px',
                                borderRadius: '50%',
                                overflow: 'hidden',
                                border: '2px solid var(--color-primary)',
                                flexShrink: 0,
                            }}
                        >
                            <img
                                src={profileImg}
                                alt={childName}
                                style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                                onError={(e) => {
                                    (e.target as HTMLImageElement).src =
                                        'data:image/svg+xml,' +
                                        encodeURIComponent(
                                            `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect fill="#E8F5E9" width="100" height="100"/><text x="50" y="65" text-anchor="middle" font-size="40">${childName.charAt(0)}</text></svg>`
                                        );
                                }}
                            />
                        </div>
                        <div
                            style={{
                                padding: '14px 20px',
                                borderRadius: '20px 20px 20px 4px',
                                background: 'white',
                                border: '1px solid var(--color-border)',
                                fontSize: 'var(--font-size-base)',
                                color: 'var(--color-text-light)',
                            }}
                        >
                            입력 중...
                        </div>
                    </div>
                )}

                <div ref={messagesEndRef} />
            </div>

            {/* 입력 영역 */}
            <div
                style={{
                    background: 'white',
                    padding: '16px 24px',
                    borderTop: '1px solid var(--color-border)',
                    position: 'sticky',
                    bottom: 0,
                }}
            >
                <div
                    style={{
                        maxWidth: '900px',
                        margin: '0 auto',
                        display: 'flex',
                        gap: '12px',
                        alignItems: 'center',
                    }}
                >
                    <input
                        ref={inputRef}
                        type="text"
                        className="input"
                        placeholder="메시지를 입력하세요..."
                        value={input}
                        onChange={(e) => setInput(e.target.value)}
                        onKeyDown={handleKeyDown}
                        disabled={loading}
                        style={{
                            flex: 1,
                            fontSize: 'var(--font-size-base)',
                            borderRadius: '28px',
                            paddingLeft: '24px',
                        }}
                    />
                    <button
                        onClick={sendMessage}
                        disabled={loading || !input.trim()}
                        className="btn btn-primary"
                        style={{
                            width: '64px',
                            height: '56px',
                            borderRadius: '50%',
                            padding: 0,
                            fontSize: '24px',
                            flexShrink: 0,
                        }}
                    >
                        {loading ? '⏳' : '➤'}
                    </button>
                </div>
            </div>
        </main>
    );
}
