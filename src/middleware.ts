import { type NextRequest, NextResponse } from 'next/server';
import { createServerClient, serializeCookieHeader } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  // Rotas públicas
  const publicRoutes = ['/login', '/register', '/'];

  // Verificar se a rota é pública
  if (publicRoutes.some((route) => request.nextUrl.pathname === route)) {
    return NextResponse.next();
  }

  // Para rotas protegidas, verificar autenticação
  if (request.nextUrl.pathname.startsWith('/dashboard')) {
    let response = NextResponse.next({
      request: {
        headers: request.headers,
      },
    });

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return request.cookies.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) => {
              response.cookies.set(name, value, options);
            });
          },
        },
      }
    );

    const {
      data: { user },
    } = await supabase.auth.getUser();

    // Se não houver usuário, redirecionar para login
    if (!user) {
      return NextResponse.redirect(new URL('/login', request.url));
    }

    return response;
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|public).*)',
  ],
};
