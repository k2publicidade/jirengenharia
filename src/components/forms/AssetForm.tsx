'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/forms/FormField';
import {
  createAssetSchema,
  type CreateAssetInput,
  ASSET_TYPES,
} from '@/lib/validations/assets';
import type { Database } from '@/types/database.types';

type Asset = Database['public']['Tables']['assets']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];

interface AssetFormProps {
  initialData?: Asset;
  locations?: Location[];
  onSubmit: (data: CreateAssetInput) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function AssetForm({
  initialData,
  locations = [],
  onSubmit,
  isLoading = false,
  submitLabel = 'Salvar Ativo',
}: AssetFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateAssetInput>({
    resolver: zodResolver(createAssetSchema),
    defaultValues: initialData
      ? {
          asset_type: initialData.asset_type,
          brand: initialData.brand || undefined,
          model: initialData.model || undefined,
          serial_number: initialData.serial_number || undefined,
          installation_date: initialData.installation_date ? initialData.installation_date.split('T')[0] : undefined,
          warranty_expiration: initialData.warranty_expiration ? initialData.warranty_expiration.split('T')[0] : undefined,
          notes: initialData.notes || undefined,
          location_id: initialData.location_id || undefined,
          is_active: initialData.is_active,
        }
      : {
          is_active: true,
        },
  });

  const handleFormSubmit = async (data: CreateAssetInput) => {
    setServerError(null);
    try {
      await onSubmit(data);
      if (!initialData) {
        reset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar ativo';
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

      {/* Basic Information */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold text-gray-900">Informações Básicas</h3>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Tipo de Ativo
          </label>
          <select
            {...register('asset_type')}
            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
              errors.asset_type ? 'border-red-500 bg-red-50' : 'border-gray-300'
            }`}
            required
          >
            <option value="">Selecione um tipo</option>
            {ASSET_TYPES.map((type) => (
              <option key={type.value} value={type.value}>
                {type.label}
              </option>
            ))}
          </select>
          {errors.asset_type && (
            <p className="text-red-600 text-sm mt-1">{errors.asset_type.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            label="Marca"
            placeholder="Ex: Carrier, Daikin"
            error={errors.brand?.message}
            {...register('brand')}
          />

          <FormField
            label="Modelo"
            placeholder="Ex: 40XCQ060"
            error={errors.model?.message}
            {...register('model')}
          />

          <FormField
            label="Número de Série"
            placeholder="Ex: SN123456789"
            error={errors.serial_number?.message}
            {...register('serial_number')}
          />
        </div>
      </div>

      {/* Dates and Location */}
      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900">Datas e Localização</h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <FormField
            label="Data de Instalação"
            type="date"
            error={errors.installation_date?.message}
            {...register('installation_date')}
          />

          <FormField
            label="Validade da Garantia"
            type="date"
            error={errors.warranty_expiration?.message}
            {...register('warranty_expiration')}
          />

          {locations.length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Local (Opcional)
              </label>
              <select
                {...register('location_id')}
                className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                  errors.location_id ? 'border-red-500 bg-red-50' : 'border-gray-300'
                }`}
              >
                <option value="">Nenhum local específico</option>
                {locations.map((location) => (
                  <option key={location.id} value={location.id}>
                    {location.name}
                  </option>
                ))}
              </select>
              {errors.location_id && (
                <p className="text-red-600 text-sm mt-1">{errors.location_id.message}</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Notes Section */}
      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900">Informações Adicionais</h3>

        <FormField
          label="Notas"
          placeholder="Informações adicionais sobre este ativo (opcional)"
          error={errors.notes?.message}
          {...register('notes')}
          as="textarea"
          rows={4}
        />
      </div>

      <div className="flex items-center gap-3 border-t pt-6">
        <input
          type="checkbox"
          id="is_active"
          {...register('is_active')}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
          Ativo ativo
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
