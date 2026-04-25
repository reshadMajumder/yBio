import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function proxy(req: NextRequest) {
  const url = req.nextUrl;
  const hostname = req.headers.get('host') || '';

  // Define allowed domains (localhost in this case)
  const allowedDomains = ['localhost:3000', '127.0.0.1:3000'];

  // Check if the current hostname is a subdomain
  let subdomain = '';
  if (hostname.includes('.localhost:3000')) {
    subdomain = hostname.split('.localhost:3000')[0];
  } else if (hostname.includes('.127.0.0.1:3000')) {
    subdomain = hostname.split('.127.0.0.1:3000')[0];
  }

  // If there's a subdomain and it's not 'www' or 'api'
  if (subdomain && subdomain !== 'www' && subdomain !== 'api') {
    // Rewrite the URL to /bio/[subdomain]
    return NextResponse.rewrite(new URL(`/bio/${subdomain}${url.pathname}`, req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};
