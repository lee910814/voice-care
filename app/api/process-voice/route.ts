import { NextRequest, NextResponse } from 'next/server';
import Groq from 'groq-sdk';
import { Pinecone } from '@pinecone-database/pinecone';
import fs from 'fs';
import path from 'path';
import os from 'os';

// API 클라이언트 초기화
const groq = new Groq({
  apiKey: process.env.GROQ_API_KEY,
});

const pc = new Pinecone({
  apiKey: process.env.PINECONE_API_KEY!,
});

// 텍스트를 벡터로 변환하는 함수
async function getEmbedding(text: string): Promise<number[]> {
  try {
    const response = await fetch('https://api.jina.ai/v1/embeddings', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.JINA_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        input: [text],
        model: 'jina-embeddings-v2-base-en',
      }),
    });

    const data = await response.json();
    return data.data[0].embedding;
  } catch (error) {
    console.error('임베딩 생성 오류:', error);
    return new Array(768).fill(0);
  }
}

// 감정 분석 함수
function analyzeEmotion(text: string): { score: number; status: string } {
  const sadKeywords = ['힘들', '외로', '슬프', '아프', '우울', '지쳤', '무기력', '걱정', '불안', '겁나', '무서'];
  const happyKeywords = ['좋아', '행복', '기쁘', '즐거', '감사', '맛있', '재미', '웃', '신나', '편안'];

  let sadCount = 0;
  let happyCount = 0;

  sadKeywords.forEach((keyword) => {
    if (text.includes(keyword)) sadCount++;
  });

  happyKeywords.forEach((keyword) => {
    if (text.includes(keyword)) happyCount++;
  });

  if (sadCount > happyCount) {
    return { score: 0.7, status: '주의 필요' };
  } else if (happyCount > sadCount) {
    return { score: 0.3, status: '양호' };
  } else {
    return { score: 0.5, status: '보통' };
  }
}

// 건강 상태 분석 함수
interface HealthStatus {
  sleep: string;
  meal: string;
  exercise: string;
  pain: string;
  overall: string;
}

function analyzeHealth(text: string): HealthStatus {
  const health: HealthStatus = {
    sleep: '미확인',
    meal: '미확인',
    exercise: '미확인',
    pain: '미확인',
    overall: '미확인',
  };

  // 수면 분석
  if (text.includes('잘 잤') || text.includes('잘 자') || text.includes('푹 잤') || text.includes('숙면')) {
    health.sleep = '양호';
  } else if (text.includes('못 잤') || text.includes('잠이 안') || text.includes('불면') || text.includes('뒤척')) {
    health.sleep = '주의';
  }

  // 식사 분석
  if (text.includes('밥 먹') || text.includes('식사') || text.includes('맛있') || text.includes('잘 먹')) {
    health.meal = '양호';
  } else if (text.includes('못 먹') || text.includes('입맛') || text.includes('식욕') || text.includes('안 먹')) {
    health.meal = '주의';
  }

  // 운동 분석
  if (text.includes('산책') || text.includes('운동') || text.includes('걸었') || text.includes('체조') || text.includes('나갔')) {
    health.exercise = '양호';
  } else if (text.includes('안 나') || text.includes('못 나') || text.includes('집에만')) {
    health.exercise = '주의';
  }

  // 통증 분석
  if (text.includes('아프') || text.includes('아파') || text.includes('통증') || text.includes('쑤시') || text.includes('뻐근')) {
    health.pain = '주의';
  } else if (text.includes('괜찮') || text.includes('안 아') || text.includes('좋아졌')) {
    health.pain = '양호';
  }

  // 종합
  const statuses = [health.sleep, health.meal, health.exercise, health.pain].filter(
    (s) => s !== '미확인'
  );
  const warningCount = statuses.filter((s) => s === '주의').length;

  if (statuses.length === 0) {
    health.overall = '미확인';
  } else if (warningCount >= 2) {
    health.overall = '주의 필요';
  } else if (warningCount === 1) {
    health.overall = '보통';
  } else {
    health.overall = '양호';
  }

  return health;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const audioFile = formData.get('audio') as File;

    if (!audioFile) {
      return NextResponse.json({ error: '음성 파일이 없습니다.' }, { status: 400 });
    }

    // 임시 파일로 저장
    const buffer = Buffer.from(await audioFile.arrayBuffer());
    const tempDir = os.tmpdir();
    const tempFilePath = path.join(tempDir, `audio-${Date.now()}.webm`);
    await fs.promises.writeFile(tempFilePath, buffer);

    // 1단계: 음성을 텍스트로 변환
    const transcription = await groq.audio.transcriptions.create({
      file: fs.createReadStream(tempFilePath),
      model: 'whisper-large-v3',
    });

    const userText = transcription.text;

    // 임시 파일 삭제
    await fs.promises.unlink(tempFilePath);

    // 2단계: 감정 분석
    const emotion = analyzeEmotion(userText);

    // 3단계: 건강 상태 분석
    const health = analyzeHealth(userText);

    // 4단계: Pinecone에서 관련 추억 검색
    const index = pc.index(process.env.PINECONE_INDEX_NAME!);
    const queryEmbedding = await getEmbedding(userText);

    let relevantMemory = '';
    try {
      const queryResponse = await index.query({
        vector: queryEmbedding,
        topK: 1,
        includeMetadata: true,
      });

      if (queryResponse.matches && queryResponse.matches.length > 0) {
        const metadata = queryResponse.matches[0].metadata;
        relevantMemory = metadata && typeof metadata.text === 'string' ? metadata.text : '';
      }
    } catch (error) {
      console.log('추억 검색 중 오류 (첫 사용 시 정상):', error);
    }

    // 5단계: AI 응답 생성 (건강 관련 질문 유도 포함)
    const healthPrompt = `당신은 따뜻하고 공감 능력이 뛰어난 대화 상대입니다. 
어르신들의 건강을 챙기는 것이 중요합니다.
자연스럽게 대화하면서 다음을 확인해 주세요: 잠은 잘 주무셨는지, 식사는 하셨는지, 산책이나 운동은 하셨는지, 어디 불편한 곳은 없는지.
하지만 질문을 한꺼번에 하지 말고, 대화 흐름에 맞게 하나씩 자연스럽게 물어보세요.
짧고 따뜻하게 2-3문장으로 답변하세요.`;

    const systemPrompt = relevantMemory
      ? `${healthPrompt}\n사용자의 다음 추억을 참고하여 대답하세요: "${relevantMemory}".`
      : healthPrompt;

    const completion = await groq.chat.completions.create({
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userText },
      ],
      model: 'llama-3.1-8b-instant',
      temperature: 0.7,
    });

    const aiResponse = completion.choices[0]?.message?.content || '응답을 생성할 수 없습니다.';

    // 6단계: 이번 대화를 Pinecone에 저장 (감정 + 건강 메타데이터 포함)
    try {
      const conversationText = `사용자: ${userText}. AI 응답: ${aiResponse}`;
      const conversationEmbedding = await getEmbedding(conversationText);

      await index.upsert({
        records: [
          {
            id: `memory-${Date.now()}`,
            values: conversationEmbedding,
            metadata: {
              text: conversationText,
              transcript: userText,
              timestamp: new Date().toISOString(),
              emotionScore: emotion.score,
              emotionStatus: emotion.status,
              healthSleep: health.sleep,
              healthMeal: health.meal,
              healthExercise: health.exercise,
              healthPain: health.pain,
              healthOverall: health.overall,
            },
          },
        ]
      });
    } catch (error) {
      console.log('대화 저장 중 오류:', error);
    }

    // 7단계: 자녀 알림 발송 (감정 점수 높을 때)
    if (emotion.score >= 0.7) {
      try {
        await fetch(
          `${process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000'}/api/send-alert`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transcript: userText,
              emotionScore: emotion.score,
              emotionStatus: emotion.status,
            }),
          }
        );
        console.log('알림 발송 완료');
      } catch (error) {
        console.log('알림 발송 오류:', error);
      }
    }

    // 8단계: 응답 반환
    return NextResponse.json({
      transcript: userText,
      response: aiResponse,
      emotion: emotion,
      health: health,
    });
  } catch (error) {
    console.error('처리 중 오류:', error);
    return NextResponse.json({ error: '처리 중 오류가 발생했습니다.' }, { status: 500 });
  }
}