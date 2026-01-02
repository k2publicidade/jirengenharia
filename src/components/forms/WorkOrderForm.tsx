'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/forms/FormField';
import {
  createWorkOrderSchema,
  type CreateWorkOrderInput,
  WORK_ORDER_PRIORITY,
  type ChecklistItem,
} from '@/lib/validations/work-orders';
import type { Database } from '@/types/database.types';

type Service = Database['public']['Tables']['services']['Row'];
type Professional = Database['public']['Tables']['professionals']['Row'];
type Client = Database['public']['Tables']['clients']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];
type Asset = Database['public']['Tables']['assets']['Row'];

interface WorkOrderFormProps {
  clients: Client[];
  locations: Location[];
  services: Service[];
  professionals: Professional[];
  assets: Asset[];
  selectedClientId?: string;
  onSubmit: (data: CreateWorkOrderInput) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function WorkOrderForm({
  clients,
  locations,
  services,
  professionals,
  assets,
  selectedClientId,
  onSubmit,
  isLoading = false,
  submitLabel = 'Criar OS',
}: WorkOrderFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [selectedProfessionals, setSelectedProfessionals] = useState<string[]>([]);
  const [checklistItems, setChecklistItems] = useState<Partial<ChecklistItem>[]>([]);
  const [newChecklistItem, setNewChecklistItem] = useState('');

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
    watch,
    setValue,
  } = useForm<CreateWorkOrderInput>({
    resolver: zodResolver(createWorkOrderSchema),
    defaultValues: {
      client_id: selectedClientId || '',
      priority: 'medium',
      professional_ids: [],
      checklist_items: [],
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

  const handleAddProfessional = (profId: string) => {
    if (!selectedProfessionals.includes(profId)) {
      const newList = [...selectedProfessionals, profId];
      setSelectedProfessionals(newList);
      setValue('professional_ids', newList);
    }
  };

  const handleRemoveProfessional = (profId: string) => {
    const newList = selectedProfessionals.filter((id) => id !== profId);
    setSelectedProfessionals(newList);
    setValue('professional_ids', newList);
  };

  const handleAddChecklistItem = () => {
    if (newChecklistItem.trim()) {
      const newItem: Partial<ChecklistItem> = {
        item: newChecklistItem.trim(),
        is_checked: false,
        order_index: checklistItems.length,
      };
      const newList = [...checklistItems, newItem];
      setChecklistItems(newList);
      setValue('checklist_items', newList as ChecklistItem[]);
      setNewChecklistItem('');
    }
  };

  const handleRemoveChecklistItem = (index: number) => {
    const newList = checklistItems.filter((_, i) => i !== index);
    setChecklistItems(newList);
    setValue('checklist_items', newList as ChecklistItem[]);
  };

  const handleFormSubmit = async (data: CreateWorkOrderInput) => {
    setServerError(null);
    try {
      data.professional_ids = selectedProfessionals;
      data.checklist_items = checklistItems as ChecklistItem[];
      await onSubmit(data);
      reset();
      setSelectedProfessionals([]);
      setChecklistItems([]);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar OS';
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

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Prioridade
            </label>
            <select
              {...register('priority')}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
            >
              {WORK_ORDER_PRIORITY.map((priority) => (
                <option key={priority.value} value={priority.value}>
                  {priority.label}
                </option>
              ))}
            </select>
          </div>

          <FormField
            label="Data Agendada (Opcional)"
            type="date"
            error={errors.scheduled_date?.message}
            {...register('scheduled_date')}
          />
        </div>
      </div>

      {/* Description */}
      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900">Detalhes</h3>

        <FormField
          label="Descrição do Serviço *"
          placeholder="Descreva o trabalho a ser realizado..."
          error={errors.description?.message}
          {...register('description')}
          as="textarea"
          rows={4}
        />

        <FormField
          label="Notas Internas (Opcional)"
          placeholder="Notas para o time interno..."
          error={errors.internal_notes?.message}
          {...register('internal_notes')}
          as="textarea"
          rows={3}
        />
      </div>

      {/* Professionals Assignment */}
      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900">Alocação de Profissionais *</h3>
        {errors.professional_ids && (
          <p className="text-red-600 text-sm">{errors.professional_ids.message}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
          {professionals.map((prof) => {
            const isSelected = selectedProfessionals.includes(prof.id);
            return (
              <button
                key={prof.id}
                type="button"
                onClick={() =>
                  isSelected
                    ? handleRemoveProfessional(prof.id)
                    : handleAddProfessional(prof.id)
                }
                className={`p-3 rounded-lg border-2 text-left transition-colors ${
                  isSelected
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-300 bg-white hover:border-blue-300'
                }`}
              >
                <p className="font-medium text-gray-900">{prof.full_name}</p>
                <p className="text-sm text-gray-600">{prof.specialty}</p>
              </button>
            );
          })}
        </div>

        {selectedProfessionals.length > 0 && (
          <div className="bg-blue-50 rounded-lg p-3">
            <p className="text-sm text-blue-900">
              <strong>{selectedProfessionals.length}</strong> profissional(is) selecionado(s)
            </p>
          </div>
        )}
      </div>

      {/* Checklist */}
      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900">Checklist (Opcional)</h3>

        <div className="flex gap-2">
          <input
            type="text"
            value={newChecklistItem}
            onChange={(e) => setNewChecklistItem(e.target.value)}
            onKeyPress={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddChecklistItem();
              }
            }}
            placeholder="Adicione um item ao checklist..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            type="button"
            onClick={handleAddChecklistItem}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Adicionar
          </button>
        </div>

        {checklistItems.length > 0 && (
          <div className="space-y-2">
            {checklistItems.map((item, index) => (
              <div
                key={index}
                className="flex items-center justify-between bg-gray-50 p-3 rounded-lg"
              >
                <span className="text-gray-700">{item.item}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveChecklistItem(index)}
                  className="text-red-600 hover:text-red-700 text-sm font-medium"
                >
                  Remover
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="flex gap-3 pt-4 border-t">
        <Button type="submit" isLoading={isLoading}>
          {submitLabel}
        </Button>
        <Button
          type="button"
          variant="secondary"
          onClick={() => {
            reset();
            setSelectedProfessionals([]);
            setChecklistItems([]);
          }}
        >
          Limpar
        </Button>
      </div>
    </form>
  );
}
