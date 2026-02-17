import { NextRequest, NextResponse } from 'next/server';
import crypto from 'crypto';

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
        const { name, phone, password, role } = await request.json();

        if (!name || !phone || !password) {
            return NextResponse.json(
                { error: '모든 필드를 입력해 주세요' },
                { status: 400 }
            );
        }

        if (password.length < 4) {
            return NextResponse.json(
                { error: '비밀번호는 4자리 이상이어야 합니다' },
                { status: 400 }
            );
        }

        // 이미 등록된 전화번호 확인
        if (global.users.has(phone)) {
            return NextResponse.json(
                { error: '이미 등록된 전화번호입니다' },
                { status: 409 }
            );
        }

        // 사용자 저장
        global.users.set(phone, {
            name,
            phone,
            password: hashPassword(password),
            role: role || 'senior',
        });

        // 자동 로그인
        const token = crypto.randomBytes(32).toString('hex');

        const response = NextResponse.json({
            success: true,
            user: { name, phone, role: role || 'senior' },
        });

        response.cookies.set('session-token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 60 * 60 * 24 * 7,
            path: '/',
        });

        response.cookies.set(
            'user-info',
            JSON.stringify({ name, role: role || 'senior' }),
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
        return NextResponse.json(
            { error: '회원가입 처리 중 오류가 발생했습니다' },
            { status: 500 }
        );
    }
}
