'use client';
import { useState, useEffect } from 'react';

interface Conversation {
  id: string;
  date: string;
  transcript: string;
  emotionScore: number;
  emotionStatus: string;
  healthSleep: string;
  healthMeal: string;
  healthExercise: string;
  healthPain: string;
  healthOverall: string;
}

function getHealthIcon(status: string): string {
  switch (status) {
    case '양호': return '🟢';
    case '주의': return '🔴';
    case '보통': return '🟡';
    default: return '⚪';
  }
}

function getBadgeClass(status: string): string {
  switch (status) {
    case '양호': return 'badge badge-good';
    case '주의':
    case '주의 필요': return 'badge badge-danger';
    case '보통': return 'badge badge-warn';
    default: return 'badge';
  }
}

export default function History() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const res = await fetch('/api/conversations');
        const data = await res.json();
        setConversations(data.conversations || []);
      } catch (error) {
        console.error('데이터 로드 실패:', error);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  return (
    <main style={{ background: 'var(--color-bg)', minHeight: 'calc(100vh - 80px)' }}>
      <div className="page-container">
        <h1 className="page-title">📋 대화 기록</h1>
        <p className="page-subtitle">부모님과 나눈 모든 대화를 확인하세요</p>

        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: 'var(--font-size-lg)' }}>⏳ 데이터를 불러오는 중...</p>
          </div>
        ) : conversations.length === 0 ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: '48px', marginBottom: '16px' }}>💬</p>
            <p style={{ fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>
              아직 대화 기록이 없어요
            </p>
            <p style={{ color: 'var(--color-text-light)', marginTop: '8px' }}>
              음성 대화를 시작하면 여기에 기록됩니다
            </p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {conversations.map((conv) => (
              <div key={conv.id} className="card">
                {/* 날짜 & 상태 */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    marginBottom: '16px',
                    flexWrap: 'wrap',
                    gap: '8px',
                  }}
                >
                  <span
                    style={{
                      fontSize: 'var(--font-size-sm)',
                      color: 'var(--color-text-light)',
                      fontWeight: 500,
                    }}
                  >
                    📅{' '}
                    {new Date(conv.date).toLocaleDateString('ko-KR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: 'numeric',
                    })}
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span className={getBadgeClass(conv.emotionStatus)}>
                      감정: {conv.emotionStatus}
                    </span>
                    {conv.healthOverall !== '미확인' && (
                      <span className={getBadgeClass(conv.healthOverall)}>
                        건강: {conv.healthOverall}
                      </span>
                    )}
                  </div>
                </div>

                {/* 대화 내용 */}
                <p
                  style={{
                    fontSize: 'var(--font-size-base)',
                    lineHeight: 1.8,
                    marginBottom: '16px',
                  }}
                >
                  {conv.transcript}
                </p>

                {/* 건강 상태 태그 */}
                {conv.healthOverall !== '미확인' && (
                  <div
                    style={{
                      display: 'flex',
                      gap: '12px',
                      flexWrap: 'wrap',
                      padding: '12px 16px',
                      background: 'var(--color-bg)',
                      borderRadius: '12px',
                    }}
                  >
                    <span style={{ fontSize: 'var(--font-size-sm)' }}>
                      😴 수면: {getHealthIcon(conv.healthSleep)} {conv.healthSleep}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-sm)' }}>
                      🍚 식사: {getHealthIcon(conv.healthMeal)} {conv.healthMeal}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-sm)' }}>
                      🚶 운동: {getHealthIcon(conv.healthExercise)} {conv.healthExercise}
                    </span>
                    <span style={{ fontSize: 'var(--font-size-sm)' }}>
                      💊 통증: {getHealthIcon(conv.healthPain)} {conv.healthPain}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}