'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/forms/FormField';
import {
  createClientSchema,
  type CreateClientInput,
} from '@/lib/validations/clients';
import type { Database } from '@/types/database.types';

type Client = Database['public']['Tables']['clients']['Row'];

interface ClientFormProps {
  initialData?: Client;
  onSubmit: (data: CreateClientInput) => Promise<void>;
  isLoading?: boolean;
  submitLabel?: string;
}

export function ClientForm({
  initialData,
  onSubmit,
  isLoading = false,
  submitLabel = 'Salvar Cliente',
}: ClientFormProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [expandAddress, setExpandAddress] = useState(!!initialData?.address);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateClientInput>({
    resolver: zodResolver(createClientSchema),
    defaultValues: initialData
      ? {
          name: initialData.name,
          document: initialData.document || '',
          email: initialData.email || '',
          phone: initialData.phone || '',
          contact_person: initialData.contact_person || undefined,
          notes: initialData.notes || undefined,
          address: initialData.address || undefined,
          is_active: initialData.is_active,
        }
      : {
          is_active: true,
        },
  });

  const handleFormSubmit = async (data: CreateClientInput) => {
    setServerError(null);
    try {
      await onSubmit(data);
      if (!initialData) {
        reset();
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Erro ao salvar cliente';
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
          label="Nome da Empresa/Condomínio"
          placeholder="Ex: Empresa ABC ou Condomínio XYZ"
          error={errors.name?.message}
          {...register('name')}
          required
        />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <FormField
            label="CNPJ/CPF"
            placeholder="Ex: 00.000.000/0000-00"
            error={errors.document?.message}
            {...register('document')}
            required
          />

          <FormField
            label="Email"
            type="email"
            placeholder="Ex: contato@empresa.com.br"
            error={errors.email?.message}
            {...register('email')}
            required
          />
        </div>

        <FormField
          label="Telefone"
          type="tel"
          placeholder="Ex: (11) 99999-9999"
          error={errors.phone?.message}
          {...register('phone')}
          required
        />

        <FormField
          label="Pessoa de Contato"
          placeholder="Ex: João Silva (opcional)"
          error={errors.contact_person?.message}
          {...register('contact_person')}
        />
      </div>

      {/* Address Section */}
      <div className="space-y-4 border-t pt-6">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">Endereço</h3>
          <button
            type="button"
            onClick={() => setExpandAddress(!expandAddress)}
            className="text-sm text-blue-600 hover:text-blue-700 font-medium"
          >
            {expandAddress ? 'Ocultar' : 'Expandir'}
          </button>
        </div>

        {expandAddress && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-gray-50 p-4 rounded-lg">
            <FormField
              label="Rua"
              placeholder="Ex: Rua das Flores"
              error={errors.address?.street?.message}
              {...register('address.street')}
            />

            <FormField
              label="Número"
              placeholder="Ex: 123"
              error={errors.address?.number?.message}
              {...register('address.number')}
            />

            <FormField
              label="Bairro"
              placeholder="Ex: Centro"
              error={errors.address?.neighborhood?.message}
              {...register('address.neighborhood')}
            />

            <FormField
              label="Cidade"
              placeholder="Ex: São Paulo"
              error={errors.address?.city?.message}
              {...register('address.city')}
            />

            <FormField
              label="Estado"
              placeholder="Ex: SP"
              error={errors.address?.state?.message}
              maxLength={2}
              {...register('address.state')}
            />

            <FormField
              label="CEP"
              placeholder="Ex: 01310-100"
              error={errors.address?.postal_code?.message}
              {...register('address.postal_code')}
            />
          </div>
        )}
      </div>

      {/* Notes Section */}
      <div className="space-y-4 border-t pt-6">
        <h3 className="text-lg font-semibold text-gray-900">Informações Adicionais</h3>

        <FormField
          label="Notas"
          placeholder="Informações adicionais sobre o cliente (opcional)"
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
          Cliente ativo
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
