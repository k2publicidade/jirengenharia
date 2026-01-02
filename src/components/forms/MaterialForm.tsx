'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/forms/FormField';
import {
  createMaterialSchema,
  type CreateMaterialInput,
  MATERIAL_UNITS,
  MATERIAL_CATEGORIES,
} from '@/lib/validations/materials';
import type { Database } from '@/types/database.types';

type Material = Database['public']['Tables']['materials']['Row'];

interface MaterialFormProps {
  initialData?: Material;
  onSubmit: (data: CreateMaterialInput) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function MaterialForm({
  initialData,
  onSubmit,
  isLoading = false,
  submitLabel = 'Salvar Material',
}: MaterialFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateMaterialInput>({
    resolver: zodResolver(createMaterialSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          description: initialData.description || undefined,
          unit: initialData.unit || '',
          category: initialData.category || '',
          current_stock: initialData.current_stock,
          minimum_stock: initialData.minimum_stock,
          unit_cost: initialData.unit_cost || undefined,
          is_active: initialData.is_active,
        }
      : {
          current_stock: 0,
          minimum_stock: 0,
          is_active: true,
        },
  });

  const handleFormSubmit = async (data: CreateMaterialInput) => {
    setServerError(null);
    try {
      await onSubmit(data);
      if (!initialData) {
        reset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar material';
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
        label="Nome do Material"
        placeholder="Ex: Refrigerante R-410A"
        error={errors.name?.message}
        {...register('name')}
        required
      />

      <FormField
        label="Descrição"
        placeholder="Descreva o material em detalhes (opcional)"
        error={errors.description?.message}
        {...register('description')}
        as="textarea"
        rows={4}
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Unidade
          </label>
          <select
            {...register('unit')}
            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
              errors.unit ? 'border-red-500 bg-red-50' : 'border-gray-300'
            }`}
            required
          >
            <option value="">Selecione uma unidade</option>
            {MATERIAL_UNITS.map((unit) => (
              <option key={unit.value} value={unit.value}>
                {unit.label}
              </option>
            ))}
          </select>
          {errors.unit && (
            <p className="text-red-600 text-sm mt-1">{errors.unit.message}</p>
          )}
        </div>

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
            {MATERIAL_CATEGORIES.map((cat) => (
              <option key={cat.value} value={cat.value}>
                {cat.label}
              </option>
            ))}
          </select>
          {errors.category && (
            <p className="text-red-600 text-sm mt-1">{errors.category.message}</p>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <FormField
          label="Estoque Atual"
          type="number"
          placeholder="0"
          error={errors.current_stock?.message}
          min="0"
          step="0.01"
          {...register('current_stock')}
          required
        />

        <FormField
          label="Estoque Mínimo"
          type="number"
          placeholder="0"
          error={errors.minimum_stock?.message}
          min="0"
          step="0.01"
          {...register('minimum_stock')}
          required
        />

        <FormField
          label="Custo Unitário (R$)"
          type="number"
          placeholder="0.00"
          error={errors.unit_cost?.message}
          step="0.01"
          min="0"
          {...register('unit_cost')}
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
          Material ativo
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
