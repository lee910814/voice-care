import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

export async function POST(request: NextRequest) {
  try {
    const { transcript, emotionScore, emotionStatus } = await request.json();

    // 감정 점수가 0.7 이상일 때만 알림
    if (emotionScore < 0.7) {
      return NextResponse.json({ sent: false, reason: 'Low emotion score' });
    }

    // 이메일 발송
    const { data, error } = await resend.emails.send({
      from: 'Voice Care <onboarding@resend.dev>', // Resend 기본 주소
      to: [process.env.ALERT_EMAIL!],
      subject: '⚠️ 부모님 감정 상태 알림',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #dc2626;">⚠️ 주의가 필요합니다</h2>
          
          <div style="background: #fef2f2; border-left: 4px solid #dc2626; padding: 16px; margin: 20px 0;">
            <p style="margin: 0; color: #991b1b; font-weight: bold;">
              부모님의 감정 상태가 '${emotionStatus}'로 감지되었습니다.
            </p>
          </div>

          <h3>최근 대화 내용:</h3>
          <p style="background: #f3f4f6; padding: 16px; border-radius: 8px; font-style: italic;">
            "${transcript}"
          </p>

          <div style="margin: 20px 0;">
            <p><strong>감정 점수:</strong> ${emotionScore.toFixed(2)} / 1.0</p>
            <p><strong>시간:</strong> ${new Date().toLocaleString('ko-KR')}</p>
          </div>

          <div style="background: #dbeafe; border-left: 4px solid #2563eb; padding: 16px; margin: 20px 0;">
            <h4 style="margin-top: 0;">💡 권장사항</h4>
            <ul>
              <li>가능한 빠른 시일 내 전화 통화를 권장합니다</li>
              <li>최근 건강 상태나 생활 변화를 확인해보세요</li>
              <li>지속적인 우울 증상 시 전문가 상담을 권유하세요</li>
            </ul>
          </div>

          <p style="color: #6b7280; font-size: 14px; margin-top: 30px;">
            이 알림은 AI 분석 결과이며, 전문적인 의료 진단을 대체하지 않습니다.
          </p>
        </div>
      `,
    });

    if (error) {
      return NextResponse.json({ sent: false, error }, { status: 500 });
    }

    return NextResponse.json({ sent: true, data });
  } catch (error) {
    console.error('이메일 발송 오류:', error);
    return NextResponse.json(
      { sent: false, error: '이메일 발송 실패' },
      { status: 500 }
    );
  }
}