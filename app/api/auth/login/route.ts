import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

// 간단한 인메모리 사용자 저장소 (프로덕션에서는 DB 사용 필요)
// 전역 변수로 서버가 실행되는 동안 유지됨
declare global {
    // eslint-disable-next-line no-var
    var users: Map<string, { name: string; phone: string; password: string; role: string }>;
}

if (!global.users) {
    global.users = new Map();
}

function hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
}

export async function POST(request: NextRequest) {
    try {
        const { phone, password } = await request.json();

        if (!phone || !password) {
            return NextResponse.json(
                { error: '전화번호와 비밀번호를 입력해 주세요' },
                { status: 400 }
            );
        }

        const user = global.users.get(phone);
        if (!user) {
            return NextResponse.json({ error: '등록되지 않은 전화번호입니다' }, { status: 401 });
        }

        if (user.password !== hashPassword(password)) {
            return NextResponse.json({ error: '비밀번호가 올바르지 않습니다' }, { status: 401 });
        }

        // 세션 토큰 생성
        const token = crypto.randomBytes(32).toString('hex');

        const response = NextResponse.json({
            success: true,
            user: { name: user.name, phone: user.phone, role: user.role },
        });

        // 쿠키에 세션 토큰 저장
        response.cookies.set('session-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7, // 7일
            path: '/',
        });

        // 사용자 정보 쿠키 (클라이언트에서 읽기 위해)
        response.cookies.set(
            'user-info',
            JSON.stringify({ name: user.name, role: user.role }),
            {
                httpOnly: false,
                secure: process.env.NODE_ENV === 'production',
                sameSite: 'lax',
                maxAge: 60 * 60 * 24 * 7,
                path: '/',
            }
        );

        return response;
    } catch {
        return NextResponse.json({ error: '로그인 처리 중 오류가 발생했습니다' }, { status: 500 });
    }
}
