'use client';
import { useState, useEffect } from 'react';

interface PricingModalProps {
    onClose: () => void;
    daysLeft: number;
}

const plans = [
    {
        name: '무료 체험',
        price: '0원',
        period: '7일',
        features: ['하루 1회 AI 전화', '기본 감정 분석', '대화 기록 3일'],
        current: true,
        color: '#95A5A6',
    },
    {
        name: '기본',
        price: '9,900원',
        period: '/ 월',
        features: ['하루 3회 AI 전화', '감정 + 건강 분석', '대화 기록 무제한', '이메일 알림'],
        recommended: true,
        color: '#27AE60',
    },
    {
        name: '프리미엄',
        price: '19,900원',
        period: '/ 월',
        features: [
            '무제한 AI 전화',
            '고급 감정 분석',
            '우울증 조기 감지',
            '대화 기록 무제한',
            '긴급 알림 (SMS + 이메일)',
            '전문 상담 연계',
        ],
        color: '#E67E22',
    },
];

export default function PricingModal({ onClose, daysLeft }: PricingModalProps) {
    const [selectedPlan, setSelectedPlan] = useState<number | null>(null);
    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        setTimeout(() => setIsVisible(true), 50);
    }, []);

    const handleClose = () => {
        setIsVisible(false);
        setTimeout(onClose, 300);
    };

    const handleSubscribe = () => {
        if (selectedPlan !== null) {
            alert(`${plans[selectedPlan].name} 요금제를 선택하셨습니다.\n결제 페이지로 이동합니다.`);
            handleClose();
        }
    };

    return (
        <div
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                zIndex: 2000,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '20px',
                opacity: isVisible ? 1 : 0,
                transition: 'opacity 0.3s ease',
            }}
        >
            {/* 배경 */}
            <div
                onClick={handleClose}
                style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    right: 0,
                    bottom: 0,
                    background: 'rgba(0,0,0,0.5)',
                }}
            />

            {/* 모달 */}
            <div
                style={{
                    position: 'relative',
                    background: 'white',
                    borderRadius: '24px',
                    maxWidth: '900px',
                    width: '100%',
                    maxHeight: '90vh',
                    overflowY: 'auto',
                    padding: '40px 32px',
                    boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
                    transform: isVisible ? 'translateY(0)' : 'translateY(30px)',
                    transition: 'transform 0.3s ease',
                }}
            >
                {/* 닫기 */}
                <button
                    onClick={handleClose}
                    style={{
                        position: 'absolute',
                        top: '16px',
                        right: '16px',
                        background: 'none',
                        border: 'none',
                        fontSize: '24px',
                        cursor: 'pointer',
                        padding: '8px',
                    }}
                >
                    ✕
                </button>

                {/* 헤더 */}
                <div style={{ textAlign: 'center', marginBottom: '32px' }}>
                    <p style={{ fontSize: '36px', marginBottom: '8px' }}>💚</p>
                    <h2 style={{ fontSize: '28px', fontWeight: 700, marginBottom: '8px' }}>
                        요금제 안내
                    </h2>
                    {daysLeft > 0 ? (
                        <p style={{ color: '#E67E22', fontSize: '16px', fontWeight: 600 }}>
                            ⏰ 무료 체험 {daysLeft}일 남았습니다
                        </p>
                    ) : (
                        <p style={{ color: '#E74C3C', fontSize: '16px', fontWeight: 600 }}>
                            ⚠️ 무료 체험 기간이 만료되었습니다
                        </p>
                    )}
                </div>

                {/* 요금제 카드 */}
                <div
                    style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                        gap: '20px',
                        marginBottom: '32px',
                    }}
                >
                    {plans.map((plan, i) => (
                        <div
                            key={plan.name}
                            onClick={() => !plan.current && setSelectedPlan(i)}
                            style={{
                                border: selectedPlan === i
                                    ? `3px solid ${plan.color}`
                                    : plan.current
                                        ? '2px solid #E8DDD4'
                                        : '2px solid #E8DDD4',
                                borderRadius: '20px',
                                padding: '28px 24px',
                                cursor: plan.current ? 'default' : 'pointer',
                                position: 'relative',
                                background: selectedPlan === i ? `${plan.color}08` : plan.current ? '#FAFAFA' : 'white',
                                transition: 'all 0.2s',
                                opacity: plan.current ? 0.7 : 1,
                            }}
                        >
                            {plan.recommended && (
                                <span
                                    style={{
                                        position: 'absolute',
                                        top: '-12px',
                                        left: '50%',
                                        transform: 'translateX(-50%)',
                                        background: plan.color,
                                        color: 'white',
                                        padding: '4px 16px',
                                        borderRadius: '20px',
                                        fontSize: '13px',
                                        fontWeight: 700,
                                    }}
                                >
                                    추천
                                </span>
                            )}
                            <h3 style={{ fontSize: '20px', fontWeight: 700, marginBottom: '8px', color: plan.color }}>
                                {plan.name}
                            </h3>
                            <div style={{ marginBottom: '20px' }}>
                                <span style={{ fontSize: '32px', fontWeight: 800 }}>{plan.price}</span>
                                <span style={{ fontSize: '14px', color: '#999' }}> {plan.period}</span>
                            </div>
                            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
                                {plan.features.map((f) => (
                                    <li key={f} style={{ fontSize: '14px', marginBottom: '8px', color: '#555' }}>
                                        ✓ {f}
                                    </li>
                                ))}
                            </ul>
                            {plan.current && (
                                <p style={{ marginTop: '16px', fontSize: '13px', color: '#999', fontWeight: 600 }}>
                                    현재 사용 중
                                </p>
                            )}
                        </div>
                    ))}
                </div>

                {/* 구독 버튼 */}
                <div style={{ textAlign: 'center' }}>
                    <button
                        onClick={handleSubscribe}
                        disabled={selectedPlan === null}
                        className="btn btn-primary btn-lg"
                        style={{
                            fontSize: '18px',
                            padding: '16px 48px',
                            opacity: selectedPlan === null ? 0.5 : 1,
                            minWidth: '200px',
                        }}
                    >
                        {selectedPlan !== null ? `${plans[selectedPlan].name} 구독하기` : '요금제를 선택하세요'}
                    </button>
                    <p style={{ marginTop: '12px', fontSize: '13px', color: '#999' }}>
                        언제든 해지 가능 · 부모님에게는 표시되지 않습니다
                    </p>
                </div>
            </div>
        </div>
    );
}
