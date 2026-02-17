'use client';
import { useState, useRef, useEffect, useCallback } from 'react';

const MAX_DURATION = 300; // 5분

type CallState = 'idle' | 'ringing' | 'connected' | 'processing' | 'ended';

// TTS — AI 응답을 음성으로 읽어주기
function speakText(text: string) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'ko-KR';
  utterance.rate = 0.9; // 시니어용 느린 속도
  utterance.pitch = 1.0;
  utterance.volume = 1.0;
  // 한국어 음성 찾기
  const voices = window.speechSynthesis.getVoices();
  const koreanVoice = voices.find((v) => v.lang.startsWith('ko'));
  if (koreanVoice) utterance.voice = koreanVoice;
  window.speechSynthesis.speak(utterance);
}

export default function Home() {
  const [callState, setCallState] = useState<CallState>('idle');
  const [transcript, setTranscript] = useState('');
  const [aiResponse, setAiResponse] = useState('');
  const [timeLeft, setTimeLeft] = useState(MAX_DURATION);
  const [scheduledTime, setScheduledTime] = useState('');
  const [showScheduleAlert, setShowScheduleAlert] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const scheduleTimerRef = useRef<NodeJS.Timeout | null>(null);

  // 예약된 전화 시간 체크
  useEffect(() => {
    const saved = localStorage.getItem('scheduledCallTime');
    if (saved) setScheduledTime(saved);
  }, []);

  // 예약 시간 도달 시 알림
  useEffect(() => {
    if (!scheduledTime) return;

    const checkSchedule = () => {
      const now = new Date();
      const [h, m] = scheduledTime.split(':').map(Number);
      if (now.getHours() === h && now.getMinutes() === m && callState === 'idle') {
        setShowScheduleAlert(true);
        // 진동 또는 소리
        if ('vibrate' in navigator) navigator.vibrate([500, 200, 500]);
      }
    };

    scheduleTimerRef.current = setInterval(checkSchedule, 30000); // 30초마다 체크
    return () => {
      if (scheduleTimerRef.current) clearInterval(scheduleTimerRef.current);
    };
  }, [scheduledTime, callState]);

  const endCall = useCallback(() => {
    if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
      mediaRecorderRef.current.stop();
    }
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    setCallState('ended');
  }, []);

  // 시간 초과 시 자동 종료
  useEffect(() => {
    if (timeLeft <= 0 && callState === 'connected') {
      endCall();
    }
  }, [timeLeft, callState, endCall]);

  const startCall = async () => {
    setShowScheduleAlert(false);
    setTranscript('');
    setAiResponse('');
    setCallState('ringing');

    // 1초 후 연결 (전화 거는 느낌)
    setTimeout(async () => {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        streamRef.current = stream;
        const mediaRecorder = new MediaRecorder(stream, {
          audioBitsPerSecond: 16000,
        });
        mediaRecorderRef.current = mediaRecorder;
        chunksRef.current = [];

        mediaRecorder.ondataavailable = (e) => {
          if (e.data.size > 0) chunksRef.current.push(e.data);
        };

        mediaRecorder.onstop = async () => {
          const audioBlob = new Blob(chunksRef.current, { type: 'audio/webm' });
          await sendAudioToServer(audioBlob);
          if (streamRef.current) {
            streamRef.current.getTracks().forEach((t) => t.stop());
          }
        };

        mediaRecorder.start();
        setCallState('connected');
        setTimeLeft(MAX_DURATION);

        timerRef.current = setInterval(() => {
          setTimeLeft((prev) => {
            if (prev <= 1) return 0;
            return prev - 1;
          });
        }, 1000);
      } catch {
        alert('마이크 접근 권한이 필요합니다!');
        setCallState('idle');
      }
    }, 1500);
  };

  const hangUp = () => {
    endCall();
  };

  const sendAudioToServer = async (audioBlob: Blob) => {
    setCallState('processing');
    const formData = new FormData();
    formData.append('audio', audioBlob, 'recording.webm');

    try {
      const response = await fetch('/api/process-voice', {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();
      setTranscript(data.transcript);
      setAiResponse(data.response);
      // AI 응답 읽어주기 (TTS)
      if (data.response) speakText(data.response);
    } catch {
      const errMsg = '연결이 불안정합니다. 다시 전화해 주세요.';
      setAiResponse(errMsg);
      speakText(errMsg);
    }
  };

  const saveSchedule = (time: string) => {
    setScheduledTime(time);
    localStorage.setItem('scheduledCallTime', time);
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  const isTimeWarning = timeLeft <= 60 && callState === 'connected';

  return (
    <main style={{ background: 'var(--color-bg)', minHeight: 'calc(100vh - 80px)' }}>
      <div className="page-container" style={{ textAlign: 'center' }}>

        {/* 예약 전화 알림 */}
        {showScheduleAlert && (
          <div
            className="card"
            style={{
              position: 'fixed',
              top: '50%',
              left: '50%',
              transform: 'translate(-50%, -50%)',
              zIndex: 1000,
              maxWidth: '400px',
              width: '90%',
              padding: '40px',
              textAlign: 'center',
              background: 'white',
              boxShadow: '0 20px 60px rgba(0,0,0,0.3)',
              animation: 'pulse-record 1.5s ease-in-out infinite',
            }}
          >
            <p style={{ fontSize: '64px', marginBottom: '16px' }}>📞</p>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, marginBottom: '12px' }}>
              전화할 시간이에요!
            </h2>
            <p style={{ color: 'var(--color-text-light)', marginBottom: '24px', fontSize: 'var(--font-size-base)' }}>
              지금 편하게 이야기 나눠볼까요?
            </p>
            <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
              <button className="btn btn-primary btn-lg" onClick={startCall} style={{ fontSize: 'var(--font-size-lg)' }}>
                📞 전화 받기
              </button>
              <button
                className="btn btn-outline"
                onClick={() => setShowScheduleAlert(false)}
                style={{ fontSize: 'var(--font-size-base)' }}
              >
                나중에
              </button>
            </div>
          </div>
        )}
        {showScheduleAlert && (
          <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.4)', zIndex: 999 }} />
        )}

        {/* ===== 통화 대기 상태 ===== */}
        {callState === 'idle' && (
          <>
            <div style={{ marginBottom: '36px' }}>
              <h1 className="page-title" style={{ fontSize: 'var(--font-size-2xl)' }}>
                안녕하세요! 😊
              </h1>
              <p className="page-subtitle" style={{ fontSize: 'var(--font-size-lg)' }}>
                전화 버튼을 눌러 대화를 시작하세요
              </p>
            </div>

            {/* 전화 걸기 버튼 */}
            <div className="card" style={{ padding: '48px 32px', marginBottom: '24px' }}>
              <button
                onClick={startCall}
                className="record-btn record-btn-idle"
                style={{
                  margin: '0 auto',
                  background: 'linear-gradient(145deg, #27AE60, #2D5A27)',
                }}
              >
                <span className="icon">📞</span>
                <span style={{ fontSize: 'var(--font-size-base)' }}>전화하기</span>
              </button>
              <p style={{
                marginTop: '20px',
                fontSize: 'var(--font-size-base)',
                color: 'var(--color-text-light)',
              }}>
                버튼을 누르면 바로 연결돼요
              </p>
            </div>

            {/* 예약 전화 설정 */}
            <div className="card" style={{ padding: '28px', textAlign: 'left' }}>
              <h3 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, marginBottom: '16px' }}>
                ⏰ 매일 전화 받을 시간 설정
              </h3>
              <p style={{ color: 'var(--color-text-light)', marginBottom: '16px', fontSize: 'var(--font-size-sm)' }}>
                설정한 시간이 되면 전화 알림이 와요
              </p>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'center', flexWrap: 'wrap' }}>
                <input
                  type="time"
                  className="input"
                  value={scheduledTime}
                  onChange={(e) => saveSchedule(e.target.value)}
                  style={{
                    flex: 1,
                    minWidth: '200px',
                    fontSize: 'var(--font-size-lg)',
                    textAlign: 'center',
                  }}
                />
                {scheduledTime && (
                  <span className="badge badge-good" style={{ fontSize: 'var(--font-size-sm)' }}>
                    ✅ 매일 {scheduledTime}에 알림
                  </span>
                )}
              </div>
            </div>

            {/* 이전 대화 결과 표시 */}
            {transcript && (
              <div className="card" style={{ marginTop: '24px', textAlign: 'left' }}>
                <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, marginBottom: '16px' }}>
                  📝 지난 통화 내용
                </h2>
                <div style={{ background: 'var(--color-primary-bg)', padding: '20px', borderRadius: '16px', marginBottom: '16px' }}>
                  <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: 'var(--font-size-sm)' }}>👤 내가 한 말</p>
                  <p style={{ fontSize: 'var(--font-size-base)', lineHeight: 1.8 }}>{transcript}</p>
                </div>
                {aiResponse && (
                  <div style={{ background: '#F0F7EE', padding: '20px', borderRadius: '16px' }}>
                    <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: 'var(--font-size-sm)' }}>💚 응답</p>
                    <p style={{ fontSize: 'var(--font-size-base)', lineHeight: 1.8 }}>{aiResponse}</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {/* ===== 전화 거는 중 ===== */}
        {callState === 'ringing' && (
          <div className="card" style={{ padding: '60px 32px' }}>
            <p style={{ fontSize: '80px', marginBottom: '24px' }}>📞</p>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, marginBottom: '12px' }}>
              연결 중...
            </h2>
            <p style={{
              color: 'var(--color-text-light)',
              fontSize: 'var(--font-size-base)',
              animation: 'pulse-warning 1.5s ease-in-out infinite',
            }}>
              잠시만 기다려 주세요
            </p>
          </div>
        )}

        {/* ===== 통화 중 ===== */}
        {callState === 'connected' && (
          <div className="card" style={{ padding: '48px 32px' }}>
            <p style={{ fontSize: '64px', marginBottom: '16px' }}>🎙️</p>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, marginBottom: '8px' }}>
              통화 중
            </h2>
            <p style={{ color: 'var(--color-text-light)', marginBottom: '24px', fontSize: 'var(--font-size-base)' }}>
              편하게 말씀해 주세요
            </p>

            {/* 타이머 */}
            <div
              className={`timer ${isTimeWarning ? 'timer-warning' : ''}`}
              style={{ marginBottom: '32px', color: isTimeWarning ? undefined : 'var(--color-text)' }}
            >
              {formatTime(timeLeft)}
            </div>

            {/* 종료 버튼 */}
            <button
              onClick={hangUp}
              style={{
                width: '100px',
                height: '100px',
                borderRadius: '50%',
                background: 'linear-gradient(145deg, #E74C3C, #C0392B)',
                color: 'white',
                border: 'none',
                fontSize: '36px',
                cursor: 'pointer',
                boxShadow: '0 8px 30px rgba(231, 76, 60, 0.3)',
                transition: 'transform 0.2s',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto',
              }}
            >
              📵
            </button>
            <p style={{ marginTop: '16px', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-light)' }}>
              끊기
            </p>
          </div>
        )}

        {/* ===== 처리 중 ===== */}
        {callState === 'processing' && (
          <div className="card" style={{ padding: '60px 32px' }}>
            <p style={{ fontSize: '64px', marginBottom: '24px' }}>⏳</p>
            <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, marginBottom: '12px' }}>
              대화를 정리하고 있어요
            </h2>
            <p style={{ color: 'var(--color-text-light)', fontSize: 'var(--font-size-base)' }}>
              잠시만 기다려 주세요...
            </p>
          </div>
        )}

        {/* ===== 통화 종료 ===== */}
        {callState === 'ended' && (
          <>
            <div className="card" style={{ padding: '40px 32px', marginBottom: '24px' }}>
              <p style={{ fontSize: '48px', marginBottom: '16px' }}>✅</p>
              <h2 style={{ fontSize: 'var(--font-size-xl)', fontWeight: 700, marginBottom: '12px' }}>
                통화가 끝났어요
              </h2>
              <p style={{ color: 'var(--color-text-light)', marginBottom: '24px', fontSize: 'var(--font-size-base)' }}>
                오늘도 좋은 대화였어요!
              </p>
              <button
                className="btn btn-primary btn-lg"
                onClick={() => {
                  setCallState('idle');
                  setTimeLeft(MAX_DURATION);
                }}
                style={{ fontSize: 'var(--font-size-lg)' }}
              >
                📞 다시 전화하기
              </button>
            </div>

            {/* 통화 결과 */}
            {transcript && (
              <div className="card" style={{ textAlign: 'left' }}>
                <h2 style={{ fontSize: 'var(--font-size-lg)', fontWeight: 700, marginBottom: '16px' }}>
                  📝 통화 내용
                </h2>
                <div style={{ background: 'var(--color-primary-bg)', padding: '20px', borderRadius: '16px', marginBottom: '16px' }}>
                  <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: 'var(--font-size-sm)' }}>👤 내가 한 말</p>
                  <p style={{ fontSize: 'var(--font-size-base)', lineHeight: 1.8 }}>{transcript}</p>
                </div>
                {aiResponse && (
                  <div style={{ background: '#F0F7EE', padding: '20px', borderRadius: '16px' }}>
                    <p style={{ fontWeight: 600, marginBottom: '8px', fontSize: 'var(--font-size-sm)' }}>💚 응답</p>
                    <p style={{ fontSize: 'var(--font-size-base)', lineHeight: 1.8 }}>{aiResponse}</p>
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}