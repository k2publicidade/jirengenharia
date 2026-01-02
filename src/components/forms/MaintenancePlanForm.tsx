'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/forms/FormField';
import {
  createMaintenancePlanSchema,
  type CreateMaintenancePlanInput,
  MAINTENANCE_FREQUENCY,
} from '@/lib/validations/maintenance-plans';
import type { Database } from '@/types/database.types';

type Client = Database['public']['Tables']['clients']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];
type Service = Database['public']['Tables']['services']['Row'];
type Asset = Database['public']['Tables']['assets']['Row'];

type MaintenancePlan = {
  id: string;
  organization_id: string;
  client_id: string;
  location_id: string;
  service_id: string;
  asset_id: string | null;
  name: string;
  frequency: 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual';
  next_execution_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

interface MaintenancePlanFormProps {
  clients: Client[];
  locations: Location[];
  services: Service[];
  assets: Asset[];
  initialData?: MaintenancePlan;
  selectedClientId?: string;
  onSubmit: (data: CreateMaintenancePlanInput) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function MaintenancePlanForm({
  clients,
  locations,
  services,
  assets,
  initialData,
  selectedClientId,
  onSubmit,
  isLoading = false,
  submitLabel = 'Salvar Plano',
}: MaintenancePlanFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
  } = useForm<CreateMaintenancePlanInput>({
    resolver: zodResolver(createMaintenancePlanSchema),
    defaultValues: initialData
      ? {
          client_id: initialData.client_id,
          location_id: initialData.location_id,
          service_id: initialData.service_id,
          asset_id: initialData.asset_id || undefined,
          name: initialData.name,
          frequency: initialData.frequency as any,
          next_execution_date: initialData.next_execution_date,
          is_active: initialData.is_active,
        }
      : {
          client_id: selectedClientId || '',
          frequency: 'monthly',
          is_active: true,
        },
  });

  const clientId = watch('client_id');
  const locationId = watch('location_id');

  // Filter locations by selected client
  const availableLocations = clientId
    ? locations.filter((loc) => loc.client_id === clientId)
    : [];

  // Filter assets by selected location
  const availableAssets = locationId
    ? assets.filter((asset) => asset.location_id === locationId)
    : [];

  const handleFormSubmit = async (data: CreateMaintenancePlanInput) => {
    setServerError(null);
    try {
      await onSubmit(data);
      if (!initialData) {
        reset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar plano';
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

        <FormField
          label="Nome do Plano *"
          placeholder="Ex: Manutenção Mensal - Sala 101"
          error={errors.name?.message}
          {...register('name')}
        />

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Cliente *
          </label>
          <select
            {...register('client_id')}
            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
              errors.client_id ? 'border-red-500 bg-red-50' : 'border-gray-300'
            }`}
            required
          >
            <option value="">Selecione um cliente</option>
            {clients.map((client) => (
              <option key={client.id} value={client.id}>
                {client.name}
              </option>
            ))}
          </select>
          {errors.client_id && (
            <p className="text-red-600 text-sm mt-1">{errors.client_id.message}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Local *
          </label>
          <select
            {...register('location_id')}
            className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
              errors.location_id ? 'border-red-500 bg-red-50' : 'border-gray-300'
            }`}
            required
            disabled={!clientId}
          >
            <option value="">
              {clientId ? 'Selecione um local' : 'Selecione um cliente primeiro'}
            </option>
            {availableLocations.map((location) => (
              <option key={location.id} value={location.id}>
                {location.name}
              </option>
            ))}
          </select>
          {errors.location_id && (
            <p className="text-red-600 text-sm mt-1">{errors.location_id.message}</p>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Serviço *
            </label>
            <select
              {...register('service_id')}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                errors.service_id ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              required
            >
              <option value="">Selecione um serviço</option>
              {services.map((service) => (
                <option key={service.id} value={service.id}>
                  {service.name}
                </option>
              ))}
            </select>
            {errors.service_id && (
              <p className="text-red-600 text-sm mt-1">{errors.service_id.message}</p>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Ativo (Opcional)
            </label>
            <select
              {...register('asset_id')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
              disabled={!locationId}
            >
              <option value="">
                {locationId ? 'Selecione um ativo' : 'Selecione um local primeiro'}
              </option>
              {availableAssets.map((asset) => (
                <option key={asset.id} value={asset.id}>
                  {asset.asset_type} {asset.brand && `- ${asset.brand}`}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Schedule */}
      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900">Agendamento</h3>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Frequência *
            </label>
            <select
              {...register('frequency')}
              className={`w-full px-4 py-2 border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition ${
                errors.frequency ? 'border-red-500 bg-red-50' : 'border-gray-300'
              }`}
              required
            >
              {MAINTENANCE_FREQUENCY.map((freq) => (
                <option key={freq.value} value={freq.value}>
                  {freq.label}
                </option>
              ))}
            </select>
            {errors.frequency && (
              <p className="text-red-600 text-sm mt-1">{errors.frequency.message}</p>
            )}
          </div>

          <FormField
            label="Próxima Execução *"
            type="date"
            error={errors.next_execution_date?.message}
            {...register('next_execution_date')}
          />
        </div>

        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-700">
            <strong>Informação:</strong> A próxima execução será calculada automaticamente após cada geração de OS de manutenção preventiva.
          </p>
        </div>
      </div>

      {/* Status */}
      <div className="flex items-center gap-3 border-t pt-6">
        <input
          type="checkbox"
          id="is_active"
          {...register('is_active')}
          className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
        />
        <label htmlFor="is_active" className="text-sm font-medium text-gray-700">
          Plano ativo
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
