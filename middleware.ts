import { NextRequest, NextResponse } from 'next/server';

// 인증 없이 접근 가능한 경로
const publicPaths = ['/login', '/signup', '/api/auth/login', '/api/auth/signup'];

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // 공개 경로는 인증 불필요
    if (publicPaths.some((path) => pathname.startsWith(path))) {
        return NextResponse.next();
    }

    // API 경로는 인증 체크하지 않음 (API 자체적으로 처리)
    if (pathname.startsWith('/api/')) {
        return NextResponse.next();
    }

    // 정적 파일은 통과
    if (pathname.startsWith('/_next') || pathname.includes('.')) {
        return NextResponse.next();
    }

    // 세션 토큰 확인
    const sessionToken = request.cookies.get('session-token')?.value;

    if (!sessionToken) {
        // 로그인 페이지로 리다이렉트
        const loginUrl = new URL('/login', request.url);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
