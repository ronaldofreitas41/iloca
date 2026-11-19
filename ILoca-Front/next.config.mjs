/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    ignoreBuildErrors: true,
  },
  images: {
    unoptimized: true,
  },
  // /api/* é atendido por app/api/[...path]/route.ts, que encaminha ao gateway (API_URL)
  // trocando o cookie de sessão pelo cabeçalho Authorization: Bearer.

  // Telas protegidas nunca ficam em cache do navegador: depois do logout, o botão "voltar" não as exibe.
  // (A landing "/" e o /login, públicos, ficam de fora; arquivos estáticos também.)
  async headers() {
    return [
      {
        source: "/((?!api/|_next/|login|.*\..*).+)",
        headers: [{ key: "Cache-Control", value: "no-store, max-age=0" }],
      },
    ]
  },
}

export default nextConfig
