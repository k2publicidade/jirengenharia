'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { loginSchema, type LoginInput } from '@/lib/validations/auth';

export default function LoginPage() {
  const router = useRouter();
  const { signIn } = useAuth();
  const [formData, setFormData] = useState<LoginInput>({
    email: '',
    password: '',
  });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isLoading, setIsLoading] = useState(false);
  const [generalError, setGeneralError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    // Clear error for this field when user starts typing
    if (errors[name]) {
      setErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setGeneralError(null);
    setErrors({});

    // Validate form
    const result = loginSchema.safeParse(formData);
    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      result.error.errors.forEach((error) => {
        const path = error.path[0] as string;
        fieldErrors[path] = error.message;
      });
      setErrors(fieldErrors);
      return;
    }

    setIsLoading(true);
    try {
      await signIn(formData.email, formData.password);
      router.push('/dashboard');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao fazer login';
      setGeneralError(message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <form onSubmit={handleSubmit} className="space-y-4">
        {generalError && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
            <p className="text-red-800 text-sm">{generalError}</p>
          </div>
        )}

        <FormField
          type="email"
          name="email"
          label="Email"
          placeholder="seu@email.com"
          value={formData.email}
          onChange={handleChange}
          error={errors.email}
          required
        />

        <FormField
          type="password"
          name="password"
          label="Senha"
          placeholder="••••••••"
          value={formData.password}
          onChange={handleChange}
          error={errors.password}
          required
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isLoading}
        >
          Entrar
        </Button>
      </form>

      <div className="relative">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-gray-300" />
        </div>
        <div className="relative flex justify-center text-sm">
          <span className="px-2 bg-white text-gray-500">Ou</span>
        </div>
      </div>

      <div className="text-center space-y-2">
        <p className="text-gray-600 text-sm">Não tem uma conta?</p>
        <Link
          href="/register"
          className="inline-block px-4 py-2 text-blue-600 hover:text-blue-700 font-medium border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
        >
          Criar uma nova conta
        </Link>
      </div>

      <div className="pt-4 text-center text-xs text-gray-500">
        <p>Dados de demonstração:</p>
        <p className="mt-1">
          <code className="bg-gray-100 px-2 py-1 rounded">demo@example.com</code>
        </p>
        <p className="mt-1">
          <code className="bg-gray-100 px-2 py-1 rounded">senha123456</code>
        </p>
      </div>
    </div>
  );
}
