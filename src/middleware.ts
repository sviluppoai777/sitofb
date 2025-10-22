import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Lista delle pagine consentite
  const allowedPaths = [
    '/admin',
    '/cookie',
    '/privacy',
    '/terms',
    '/api',
    '/_next',
    '/favicon.ico',
    '/icon.png',
  ];

  // Controlla se il path è consentito
  const isAllowed = allowedPaths.some(path => pathname.startsWith(path));

  // Se il path è la root, redirect all'admin
  if (pathname === '/') {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  // Se il path non è consentito, redirect all'admin
  if (!isAllowed) {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};
