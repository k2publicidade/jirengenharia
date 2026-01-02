'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/forms/FormField';
import {
  createProfessionalSchema,
  type CreateProfessionalInput,
  PROFESSIONAL_SPECIALTIES,
} from '@/lib/validations/professionals';
import type { Database } from '@/types/database.types';

type Professional = Database['public']['Tables']['professionals']['Row'];

interface ProfessionalFormProps {
  initialData?: Professional;
  onSubmit: (data: CreateProfessionalInput) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function ProfessionalForm({
  initialData,
  onSubmit,
  isLoading = false,
  submitLabel = 'Salvar Profissional',
}: ProfessionalFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateProfessionalInput>({
    resolver: zodResolver(createProfessionalSchema),
    defaultValues: initialData
      ? {
          full_name: initialData.full_name,
          phone: initialData.phone || '',
          email: initialData.email,
          specialty: initialData.specialty || '',
          is_active: initialData.is_active,
        }
      : {
          is_active: true,
        },
  });

  const handleFormSubmit = async (data: CreateProfessionalInput) => {
    setServerError(null);
    try {
      await onSubmit(data);
      if (!initialData) {
        reset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar profissional';
      setServerError(message);
    }
  };

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} className="space-y-6">
      {serverError && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{serverError}</p>
        </div>
      )}

      <FormField
        label="Nome Completo"
        placeholder="Ex: João Silva"
        error={errors.full_name?.message}
        {...register('full_name')}
        required
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          label="Telefone"
          type="tel"
          placeholder="Ex: (11) 99999-9999"
          error={errors.phone?.message}
          {...register('phone')}
          required
        />

        <FormField
          label="Email"
          type="email"
          placeholder="Ex: joao@example.com"
          error={errors.email?.message}
          {...register('email')}
          required
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Especialidade
        </label>
        <select
          {...register('specialty')}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
            errors.specialty ? 'border-red-500 bg-red-50' : 'border-gray-300'
          }`}
          required
        >
          <option value="">Selecione uma especialidade</option>
          {PROFESSIONAL_SPECIALTIES.map((spec) => (
            <option key={spec.value} value={spec.value}>
              {spec.label}
            </option>
          ))}
        </select>
        {errors.specialty && (
          <p className="text-red-600 text-sm mt-1">{errors.specialty.message}</p>
        )}
      </div>

      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="is_active"
          {...register('is_active')}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
          Profissional ativo
        </label>
      </div>

      <div className="flex gap-3 pt-4">
        <Button type="submit" isLoading={isLoading}>
          {submitLabel}
        </Button>
        <Button type="button" variant="secondary" onClick={() => reset()}>
          Limpar
        </Button>
      </div>
    </form>
  );
}
