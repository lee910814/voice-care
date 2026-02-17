import { NextResponse } from 'next/server';
import { Pinecone } from '@pinecone-database/pinecone';

const pc = new Pinecone({
    apiKey: process.env.PINECONE_API_KEY!,
});

export async function GET() {
    try {
        const index = pc.index(process.env.PINECONE_INDEX_NAME!);

        // 더미 벡터로 최근 대화 조회 (Pinecone은 벡터 검색 기반이므로 전체 조회를 위해 제로 벡터 사용)
        const queryResponse = await index.query({
            vector: new Array(768).fill(0.1),
            topK: 30,
            includeMetadata: true,
        });

        interface ConversationRecord {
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

        const conversations: ConversationRecord[] = (queryResponse.matches || [])
            .filter((match) => match.metadata && match.metadata.timestamp)
            .map((match) => {
                const meta = match.metadata!;
                return {
                    id: match.id,
                    date: typeof meta.timestamp === 'string' ? meta.timestamp : '',
                    transcript: typeof meta.transcript === 'string' ? meta.transcript : (typeof meta.text === 'string' ? meta.text : ''),
                    emotionScore: typeof meta.emotionScore === 'number' ? meta.emotionScore : 0.5,
                    emotionStatus: typeof meta.emotionStatus === 'string' ? meta.emotionStatus : '보통',
                    healthSleep: typeof meta.healthSleep === 'string' ? meta.healthSleep : '미확인',
                    healthMeal: typeof meta.healthMeal === 'string' ? meta.healthMeal : '미확인',
                    healthExercise: typeof meta.healthExercise === 'string' ? meta.healthExercise : '미확인',
                    healthPain: typeof meta.healthPain === 'string' ? meta.healthPain : '미확인',
                    healthOverall: typeof meta.healthOverall === 'string' ? meta.healthOverall : '미확인',
                };
            })
            .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

        return NextResponse.json({ conversations });
    } catch (error) {
        console.error('대화 기록 조회 오류:', error);
        return NextResponse.json({ conversations: [] });
    }
}
