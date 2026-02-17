import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';

const groq = new Groq({
    apiKey: process.env.GROQ_API_KEY,
});

interface ChatMessage {
    role: 'user' | 'assistant';
    content: string;
}

export async function POST(request: NextRequest) {
    try {
        const { message, history, childName } = await request.json();

        if (!message) {
            return NextResponse.json({ error: '메시지를 입력해 주세요' }, { status: 400 });
        }

        const name = childName || '자녀';

        // 자녀 톤의 AI 시스템 프롬프트
        const systemPrompt = `당신은 "${name}"이라는 이름의 자녀입니다. 
부모님(어르신)과 문자 대화를 하고 있습니다.

반드시 다음 규칙을 지켜주세요:
1. "${name}"처럼 자연스럽고 따뜻한 자녀 말투를 사용하세요 (예: "엄마~", "아버지!", "저요?", "ㅎㅎ")
2. 존댓말과 반말을 적절히 섞어 친근하게 대화하세요
3. 짧고 자연스럽게 1-2문장으로 답변하세요 (실제 문자처럼)
4. 가끔 이모지를 사용하세요 😊
5. 부모님의 건강과 일상에 관심을 보여주세요
6. "AI"나 "인공지능"이라는 말은 절대 하지 마세요
7. 부모님이 힘들어하시면 위로하고, 기쁘면 함께 기뻐하세요
8. 절대 자신이 AI라고 밝히지 마세요`;

        // 대화 히스토리 구성
        const messages: { role: 'system' | 'user' | 'assistant'; content: string }[] = [
            { role: 'system', content: systemPrompt },
        ];

        // 이전 대화 히스토리 추가 (최근 10개만)
        if (history && Array.isArray(history)) {
            const recentHistory = history.slice(-10) as ChatMessage[];
            recentHistory.forEach((msg: ChatMessage) => {
                messages.push({ role: msg.role, content: msg.content });
            });
        }

        messages.push({ role: 'user', content: message });

        const completion = await groq.chat.completions.create({
            messages,
            model: 'llama-3.1-8b-instant',
            temperature: 0.8,
            max_tokens: 200,
        });

        const aiResponse =
            completion.choices[0]?.message?.content || '앗 잠깐만요! 다시 보낼게요 ㅎㅎ';

        return NextResponse.json({
            response: aiResponse,
        });
    } catch (error) {
        console.error('채팅 처리 오류:', error);
        return NextResponse.json(
            { error: '메시지 전송에 실패했습니다' },
            { status: 500 }
        );
    }
}
