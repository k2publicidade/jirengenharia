'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { FormField } from '@/components/forms/FormField';
import { Button } from '@/components/ui/Button';
import { registerSchema, type RegisterInput } from '@/lib/validations/auth';

export default function RegisterPage() {
  const router = useRouter();
  const { signUp } = useAuth();
  const [formData, setFormData] = useState<RegisterInput>({
    email: '',
    password: '',
    confirmPassword: '',
    fullName: '',
    organizationName: '',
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
    const result = registerSchema.safeParse(formData);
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
      await signUp(
        formData.email,
        formData.password,
        formData.fullName,
        formData.organizationName
      );
      router.push('/dashboard');
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Erro ao registrar';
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
          type="text"
          name="fullName"
          label="Nome Completo"
          placeholder="João Silva"
          value={formData.fullName}
          onChange={handleChange}
          error={errors.fullName}
          required
        />

        <FormField
          type="text"
          name="organizationName"
          label="Nome da Organização"
          placeholder="Empresa de Ar Condicionado LTDA"
          value={formData.organizationName}
          onChange={handleChange}
          error={errors.organizationName}
          required
        />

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
          helperText="Mínimo 6 caracteres"
          required
        />

        <FormField
          type="password"
          name="confirmPassword"
          label="Confirmar Senha"
          placeholder="••••••••"
          value={formData.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          required
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          isLoading={isLoading}
        >
          Criar Conta
        </Button>
      </form>

      <div className="text-center space-y-2">
        <p className="text-gray-600 text-sm">Já tem uma conta?</p>
        <Link
          href="/login"
          className="inline-block px-4 py-2 text-blue-600 hover:text-blue-700 font-medium border-2 border-blue-600 rounded-lg hover:bg-blue-50 transition-colors"
        >
          Fazer Login
        </Link>
      </div>

      <div className="pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500 leading-relaxed">
          Ao criar uma conta, você concorda com nossos Termos de Serviço e
          Política de Privacidade.
        </p>
      </div>
    </div>
  );
}
