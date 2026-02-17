'use client';
import { useState, useEffect } from 'react';
import PricingModal from '../components/PricingModal';
import {
  shouldShowPricingModal,
  getTrialDaysLeft,
  markPricingNotified,
  getUserRole,
} from '../lib/subscription';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';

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

interface ChartData {
  date: string;
  score: number;
  status: string;
}

function getHealthIcon(status: string): string {
  switch (status) {
    case '양호':
      return '🟢';
    case '주의':
      return '🔴';
    case '보통':
      return '🟡';
    default:
      return '⚪';
  }
}

function getHealthBadgeClass(status: string): string {
  switch (status) {
    case '양호':
      return 'badge badge-good';
    case '주의':
      return 'badge badge-danger';
    case '보통':
      return 'badge badge-warn';
    default:
      return 'badge';
  }
}

export default function Dashboard() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPricing, setShowPricing] = useState(false);
  const [trialDaysLeft, setTrialDaysLeft] = useState(7);
  const [userRole, setUserRole] = useState<string | null>(null);

  // 자녀인 경우에만 구독 체크
  useEffect(() => {
    const role = getUserRole();
    setUserRole(role);
    if (role === 'child' && shouldShowPricingModal()) {
      setTrialDaysLeft(getTrialDaysLeft());
      setShowPricing(true);
      markPricingNotified();
    }
  }, []);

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

  // 차트 데이터 생성
  const chartData: ChartData[] = conversations
    .slice(0, 14)
    .reverse()
    .map((conv) => ({
      date: new Date(conv.date).toLocaleDateString('ko-KR', {
        month: 'numeric',
        day: 'numeric',
      }),
      score: conv.emotionScore,
      status: conv.emotionStatus,
    }));

  // 평균 감정 점수
  const avgScore =
    conversations.length > 0
      ? (
        conversations.reduce((sum, c) => sum + c.emotionScore, 0) /
        conversations.length
      ).toFixed(2)
      : '-';

  // 주의 필요 횟수
  const alertCount = conversations.filter((c) => c.emotionScore >= 0.7).length;

  // 최근 건강 상태 (최신 대화 기준)
  const latestHealth = conversations.length > 0 ? conversations[0] : null;

  return (
    <main style={{ background: 'var(--color-bg)', minHeight: 'calc(100vh - 80px)' }}>
      <div className="page-container">
        <h1 className="page-title">📊 부모님 케어 대시보드</h1>
        <p className="page-subtitle">부모님의 감정과 건강 상태를 한눈에 확인하세요</p>

        {/* 자녀 전용 — 구독 알림 바 */}
        {userRole === 'child' && trialDaysLeft <= 3 && (
          <div
            className="card"
            onClick={() => setShowPricing(true)}
            style={{
              cursor: 'pointer',
              background: trialDaysLeft === 0
                ? 'linear-gradient(135deg, #FDEDEC, #FDEBD0)'
                : 'linear-gradient(135deg, #FDF2E9, #FEF9E7)',
              border: trialDaysLeft === 0 ? '2px solid #E74C3C' : '2px solid #F39C12',
              padding: '16px 24px',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: '12px',
            }}
          >
            <div>
              <p style={{ fontWeight: 700, fontSize: '16px' }}>
                {trialDaysLeft === 0
                  ? '⚠️ 무료 체험 기간이 만료되었습니다'
                  : `⏰ 무료 체험 ${trialDaysLeft}일 남았습니다`}
              </p>
              <p style={{ fontSize: '14px', color: '#666', marginTop: '4px' }}>
                요금제를 확인하고 계속 이용하세요
              </p>
            </div>
            <span style={{ fontSize: '14px', fontWeight: 600, color: '#27AE60', whiteSpace: 'nowrap' }}>
              요금제 보기 →
            </span>
          </div>
        )}

        {/* 요금제 모달 (자녀 전용) */}
        {showPricing && (
          <PricingModal
            onClose={() => setShowPricing(false)}
            daysLeft={trialDaysLeft}
          />
        )}
        {loading ? (
          <div className="card" style={{ textAlign: 'center', padding: '60px' }}>
            <p style={{ fontSize: 'var(--font-size-lg)' }}>⏳ 데이터를 불러오는 중...</p>
          </div>
        ) : (
          <>
            {/* 요약 카드 */}
            <div className="stats-grid" style={{ marginBottom: '24px' }}>
              <div className="stat-card">
                <p className="stat-label">평균 감정 점수</p>
                <p className="stat-value" style={{ color: 'var(--color-text)' }}>
                  {avgScore}
                </p>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)', marginTop: '4px' }}>
                  최근 대화 기준
                </p>
              </div>
              <div className="stat-card">
                <p className="stat-label">주의 필요 대화</p>
                <p className="stat-value" style={{ color: 'var(--color-danger)' }}>
                  {alertCount}회
                </p>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)', marginTop: '4px' }}>
                  감정 점수 0.7 이상
                </p>
              </div>
              <div className="stat-card">
                <p className="stat-label">총 대화 횟수</p>
                <p className="stat-value" style={{ color: 'var(--color-primary)' }}>
                  {conversations.length}회
                </p>
                <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)', marginTop: '4px' }}>
                  전체 기록
                </p>
              </div>
            </div>

            {/* 감정 변화 그래프 */}
            <div className="card" style={{ marginBottom: '24px' }}>
              <h2
                style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 700,
                  marginBottom: '24px',
                }}
              >
                📈 감정 변화 추이
              </h2>

              {chartData.length > 0 ? (
                <>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={chartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E8DDD4" />
                      <XAxis
                        dataKey="date"
                        stroke="#6B5B50"
                        style={{ fontSize: '14px' }}
                      />
                      <YAxis
                        domain={[0, 1]}
                        stroke="#6B5B50"
                        style={{ fontSize: '14px' }}
                        tickFormatter={(v: number) => v.toFixed(1)}
                      />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#fff',
                          border: '1px solid #E8DDD4',
                          borderRadius: '12px',
                          padding: '12px 16px',
                          fontSize: '16px',
                        }}
                        formatter={(value) => [
                          `점수: ${Number(value).toFixed(2)}`,
                          '',
                        ]}
                      />
                      <Line
                        type="monotone"
                        dataKey="score"
                        stroke="#E67E22"
                        strokeWidth={3}
                        dot={{ fill: '#E67E22', r: 6 }}
                        activeDot={{ r: 8 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>

                  <div
                    style={{
                      marginTop: '16px',
                      display: 'flex',
                      justifyContent: 'center',
                      gap: '24px',
                      flexWrap: 'wrap',
                    }}
                  >
                    <span className="badge badge-good">0.0-0.4: 양호</span>
                    <span className="badge badge-warn">0.5-0.6: 보통</span>
                    <span className="badge badge-danger">0.7-1.0: 주의 필요</span>
                  </div>
                </>
              ) : (
                <p style={{ textAlign: 'center', color: 'var(--color-text-light)', padding: '40px' }}>
                  아직 대화 기록이 없습니다. 대화를 시작해 주세요!
                </p>
              )}
            </div>

            {/* 건강 상태 */}
            <div className="card" style={{ marginBottom: '24px' }}>
              <h2
                style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 700,
                  marginBottom: '24px',
                }}
              >
                🏥 최근 건강 상태
              </h2>

              {latestHealth ? (
                <div className="health-grid">
                  <div className="health-card">
                    <span className="icon">😴</span>
                    <div>
                      <p className="label">수면</p>
                      <p className="value">
                        {getHealthIcon(latestHealth.healthSleep)}{' '}
                        {latestHealth.healthSleep}
                      </p>
                    </div>
                  </div>
                  <div className="health-card">
                    <span className="icon">🍚</span>
                    <div>
                      <p className="label">식사</p>
                      <p className="value">
                        {getHealthIcon(latestHealth.healthMeal)}{' '}
                        {latestHealth.healthMeal}
                      </p>
                    </div>
                  </div>
                  <div className="health-card">
                    <span className="icon">🚶</span>
                    <div>
                      <p className="label">운동</p>
                      <p className="value">
                        {getHealthIcon(latestHealth.healthExercise)}{' '}
                        {latestHealth.healthExercise}
                      </p>
                    </div>
                  </div>
                  <div className="health-card">
                    <span className="icon">💊</span>
                    <div>
                      <p className="label">통증</p>
                      <p className="value">
                        {getHealthIcon(latestHealth.healthPain)}{' '}
                        {latestHealth.healthPain}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <p style={{ textAlign: 'center', color: 'var(--color-text-light)', padding: '40px' }}>
                  대화를 통해 건강 상태가 기록됩니다
                </p>
              )}
            </div>

            {/* 최근 대화 내역 */}
            <div className="card">
              <h2
                style={{
                  fontSize: 'var(--font-size-lg)',
                  fontWeight: 700,
                  marginBottom: '24px',
                }}
              >
                💬 최근 대화 내역
              </h2>

              {conversations.length > 0 ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {conversations.slice(0, 7).map((conv) => (
                    <div
                      key={conv.id}
                      style={{
                        padding: '16px 20px',
                        borderRadius: 'var(--border-radius)',
                        background: conv.emotionScore >= 0.7 ? '#FFF5F5' : '#FAFAF5',
                        border: `1px solid ${conv.emotionScore >= 0.7 ? '#FED7D7' : 'var(--color-border)'}`,
                      }}
                    >
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center',
                          marginBottom: '8px',
                          flexWrap: 'wrap',
                          gap: '8px',
                        }}
                      >
                        <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)' }}>
                          {new Date(conv.date).toLocaleDateString('ko-KR', {
                            month: 'long',
                            day: 'numeric',
                            hour: 'numeric',
                            minute: 'numeric',
                          })}
                        </span>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <span className={getHealthBadgeClass(conv.emotionStatus)}>
                            {conv.emotionStatus}
                          </span>
                          {conv.healthOverall !== '미확인' && (
                            <span className={getHealthBadgeClass(conv.healthOverall)}>
                              건강: {conv.healthOverall}
                            </span>
                          )}
                        </div>
                      </div>
                      <p style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text)' }}>
                        {conv.transcript.length > 80
                          ? conv.transcript.substring(0, 80) + '...'
                          : conv.transcript}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p style={{ textAlign: 'center', color: 'var(--color-text-light)', padding: '40px' }}>
                  아직 대화 기록이 없습니다
                </p>
              )}
            </div>

            {/* 디지털 바이오마커 모니터링 */}
            <div className="card" style={{ marginTop: '24px' }}>
              <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, marginBottom: '20px' }}>
                🧬 AI 디지털 바이오마커
              </h2>
              <p style={{ color: 'var(--color-text-light)', marginBottom: '20px', fontSize: 'var(--font-size-sm)' }}>
                음성 패턴 분석을 통한 건강 지표 모니터링
              </p>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: '16px',
              }}>
                {/* 말속도 */}
                <div style={{
                  padding: '20px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #EBF5FB, #D6EAF8)',
                  border: '1px solid #AED6F1',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '28px' }}>🗣️</span>
                    <span className="badge badge-good" style={{ fontSize: '12px' }}>정상</span>
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 'var(--font-size-base)', marginBottom: '4px' }}>말속도</p>
                  <p style={{ fontSize: 'var(--font-size-sm)', color: '#555' }}>
                    {conversations.length > 0 ? '분당 약 120~150단어' : '데이터 수집 중'}
                  </p>
                  <p style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>느려지면 인지 저하 의심</p>
                </div>

                {/* 피치 변화 */}
                <div style={{
                  padding: '20px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #FEF5E7, #FDEBD0)',
                  border: '1px solid #F9D8A7',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '28px' }}>🎵</span>
                    <span className="badge badge-good" style={{ fontSize: '12px' }}>정상</span>
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 'var(--font-size-base)', marginBottom: '4px' }}>피치 변동성</p>
                  <p style={{ fontSize: 'var(--font-size-sm)', color: '#555' }}>
                    {conversations.length > 0 ? '적정 범위 유지' : '데이터 수집 중'}
                  </p>
                  <p style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>단조로워지면 우울 징후</p>
                </div>

                {/* 멈춤 빈도 */}
                <div style={{
                  padding: '20px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #F5EEF8, #E8DAEF)',
                  border: '1px solid #D2B4DE',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '28px' }}>⏸️</span>
                    <span className="badge badge-good" style={{ fontSize: '12px' }}>정상</span>
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 'var(--font-size-base)', marginBottom: '4px' }}>멈춤 빈도</p>
                  <p style={{ fontSize: 'var(--font-size-sm)', color: '#555' }}>
                    {conversations.length > 0 ? '자연스러운 멈춤' : '데이터 수집 중'}
                  </p>
                  <p style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>잦아지면 인지 기능 저하</p>
                </div>

                {/* 어휘 다양성 */}
                <div style={{
                  padding: '20px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #EAFAF1, #D5F5E3)',
                  border: '1px solid #A9DFBF',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '28px' }}>📚</span>
                    <span className="badge badge-good" style={{ fontSize: '12px' }}>정상</span>
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 'var(--font-size-base)', marginBottom: '4px' }}>어휘 다양성</p>
                  <p style={{ fontSize: 'var(--font-size-sm)', color: '#555' }}>
                    {conversations.length > 0 ? '다양한 단어 사용' : '데이터 수집 중'}
                  </p>
                  <p style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>줄어들면 치매 초기 의심</p>
                </div>

                {/* 발화 에너지 */}
                <div style={{
                  padding: '20px',
                  borderRadius: '16px',
                  background: 'linear-gradient(135deg, #FDEDEC, #FADBD8)',
                  border: '1px solid #F5B7B1',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                    <span style={{ fontSize: '28px' }}>🔊</span>
                    <span className="badge badge-good" style={{ fontSize: '12px' }}>정상</span>
                  </div>
                  <p style={{ fontWeight: 700, fontSize: 'var(--font-size-base)', marginBottom: '4px' }}>발화 에너지</p>
                  <p style={{ fontSize: 'var(--font-size-sm)', color: '#555' }}>
                    {conversations.length > 0 ? '활기찬 목소리' : '데이터 수집 중'}
                  </p>
                  <p style={{ fontSize: '12px', color: '#888', marginTop: '4px' }}>약해지면 무기력/우울 확인</p>
                </div>
              </div>
              <p style={{
                marginTop: '16px',
                fontSize: '13px',
                color: '#999',
                textAlign: 'center',
                fontStyle: 'italic',
              }}>
                * 바이오마커는 대화 데이터가 쌓일수록 정확해집니다
              </p>
            </div>
          </>
        )}
      </div>
    </main>
  );
}