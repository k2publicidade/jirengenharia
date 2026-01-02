export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-blue-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <div className="bg-white rounded-2xl shadow-xl p-8 space-y-6">
          <div className="text-center space-y-2">
            <h1 className="text-3xl font-bold text-gray-900">
              SaaS Ar Condicionado
            </h1>
            <p className="text-gray-600">
              Gestão operacional em ar condicionado
            </p>
          </div>

          {children}
        </div>

        <div className="mt-8 text-center text-sm text-gray-600">
          <p>© 2026 SaaS Ar Condicionado. Todos os direitos reservados.</p>
        </div>
      </div>
    </div>
  );
}
