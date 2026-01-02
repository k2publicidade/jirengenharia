'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/forms/FormField';
import {
  createServiceSchema,
  type CreateServiceInput,
  SERVICE_CATEGORIES,
} from '@/lib/validations/services';
import type { Database } from '@/types/database.types';

type Service = Database['public']['Tables']['services']['Row'];

interface ServiceFormProps {
  initialData?: Service;
  onSubmit: (data: CreateServiceInput) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function ServiceForm({
  initialData,
  onSubmit,
  isLoading = false,
  submitLabel = 'Salvar Serviço',
}: ServiceFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateServiceInput>({
    resolver: zodResolver(createServiceSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          description: initialData.description || undefined,
          category: initialData.category,
          estimated_duration_hours: initialData.estimated_duration_hours || undefined,
          default_price: initialData.default_price || undefined,
          is_active: initialData.is_active,
        }
      : {
          is_active: true,
        },
  });

  const handleFormSubmit = async (data: CreateServiceInput) => {
    setServerError(null);
    try {
      await onSubmit(data);
      if (!initialData) {
        reset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar serviço';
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
        label="Nome do Serviço"
        placeholder="Ex: Manutenção Preventiva Unidade Evaporadora"
        error={errors.name?.message}
        {...register('name')}
        required
      />

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Categoria
        </label>
        <select
          {...register('category')}
          className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
            errors.category ? 'border-red-500 bg-red-50' : 'border-gray-300'
          }`}
          required
        >
          <option value="">Selecione uma categoria</option>
          {SERVICE_CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>
        {errors.category && (
          <p className="text-red-600 text-sm mt-1">{errors.category.message}</p>
        )}
      </div>

      <FormField
        label="Descrição"
        placeholder="Descreva o serviço em detalhes (opcional)"
        error={errors.description?.message}
        {...register('description')}
        as="textarea"
        rows={4}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <FormField
          label="Duração Estimada (horas)"
          type="number"
          placeholder="Ex: 2.5"
          error={errors.estimated_duration_hours?.message}
          step="0.5"
          min="0"
          {...register('estimated_duration_hours')}
        />

        <FormField
          label="Preço Padrão (R$)"
          type="number"
          placeholder="Ex: 150.00"
          error={errors.default_price?.message}
          step="0.01"
          min="0"
          {...register('default_price')}
        />
      </div>

      <div className="flex items-center gap-3">
        <input
          type="checkbox"
          id="is_active"
          {...register('is_active')}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
          Serviço ativo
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

// Override FormField to support textarea
declare global {
  namespace JSX {
    interface IntrinsicElements {
      textarea: React.DetailedHTMLProps<
        React.TextareaHTMLAttributes<HTMLTextAreaElement>,
        HTMLTextAreaElement
      >;
    }
  }
}
