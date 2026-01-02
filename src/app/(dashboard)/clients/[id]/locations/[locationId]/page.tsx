'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { updateLocation, getLocationById } from '@/lib/locations';
import { LocationForm } from '@/components/forms/LocationForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateLocationInput } from '@/lib/validations/locations';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type Location = Database['public']['Tables']['client_locations']['Row'];
type Client = Database['public']['Tables']['clients']['Row'];

export default function EditLocationPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = params.id as string;
  const locationId = params.locationId as string;
  const { user, loading: authLoading } = useAuth();
  const [location, setLocation] = useState<Location | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrgId = async () => {
      if (!user) return;

      const supabase = createClient();
      const { data, error } = await supabase
        .from('users')
        .select('organization_id')
        .eq('id', user.id)
        .single() as unknown as { data: { organization_id: string } | null; error: any };

      if (error) {
        console.error('Error fetching org:', error);
        setError('Erro ao carregar organização');
        return;
      }

      if (data?.organization_id) {
        setOrgId(data.organization_id);
      }
    };

    if (!authLoading && user) {
      fetchOrgId();
    }
  }, [user, authLoading]);

  useEffect(() => {
    const fetchClientAndLocation = async () => {
      if (!orgId) return;

      setIsLoading(true);
      setError(null);

      try {
        const supabase = createClient();

        // Fetch client
        const { data: clientData, error: clientError } = await (supabase as any)
          .from('clients')
          .select('*')
          .eq('id', clientId)
          .eq('organization_id', orgId)
          .single();

        if (clientError) throw clientError;
        setClient(clientData as Client);

        // Fetch location
        const locationData = await getLocationById(locationId, clientId, orgId);
        setLocation(locationData);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar dados';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchClientAndLocation();
  }, [orgId, clientId, locationId]);

  const handleSubmit = async (data: CreateLocationInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await updateLocation(locationId, clientId, orgId, data);
      router.push(`/dashboard/clients/${clientId}/locations`);
    } catch (error) {
      console.error('Error updating location:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  if (error) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href={`/dashboard/clients/${clientId}/locations`}
          className="text-blue-600 hover:text-blue-700 text-sm"
        >
          ← Voltar para Locais
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!location) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href={`/dashboard/clients/${clientId}/locations`}
          className="text-blue-600 hover:text-blue-700 text-sm"
        >
          ← Voltar para Locais
        </Link>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">Local não encontrado</p>
        </div>
      </div>
    );
  }

  const addressParts = [];
  if (location.address) {
    const addr = location.address as any;
    if (addr.street) addressParts.push(addr.street);
    if (addr.number) addressParts.push(addr.number);
    if (addr.neighborhood) addressParts.push(addr.neighborhood);
    if (addr.city) addressParts.push(addr.city);
    if (addr.state) addressParts.push(addr.state);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link
          href={`/dashboard/clients/${clientId}/locations`}
          className="text-blue-600 hover:text-blue-700 text-sm"
        >
          ← Voltar para Locais
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">
          Editar Local: {location.name}
        </h1>
        {client && (
          <p className="text-gray-600 mt-2">
            Editando local de <strong>{client.name}</strong>
          </p>
        )}
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <LocationForm
          initialData={location}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Salvar Alterações"
        />
      </div>

      {/* Location Information Cards */}
      <div className="grid grid-cols-1 gap-6">
        {location.contact_person && (
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-600 font-medium">Pessoa de Contato</p>
            <p className="text-lg font-semibold text-blue-900 mt-1">
              {location.contact_person}
            </p>
          </div>
        )}

        {location.contact_phone && (
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-green-600 font-medium">Telefone do Local</p>
            <p className="text-lg font-semibold text-green-900 mt-1">
              {location.contact_phone}
            </p>
            <a
              href={`tel:${location.contact_phone}`}
              className="text-sm text-green-600 hover:text-green-700 mt-2 inline-block"
            >
              Ligar agora
            </a>
          </div>
        )}
      </div>

      {/* Address Information */}
      {addressParts.length > 0 && (
        <div className="bg-purple-50 rounded-lg p-4">
          <p className="text-sm text-purple-600 font-medium">Endereço</p>
          <p className="text-base font-semibold text-purple-900 mt-1">
            {addressParts.join(', ')}
          </p>
        </div>
      )}

      {/* Notes */}
      {location.notes && (
        <div className="bg-yellow-50 rounded-lg p-4">
          <p className="text-sm text-yellow-600 font-medium">Notas</p>
          <p className="text-base text-yellow-900 mt-1 whitespace-pre-wrap">
            {location.notes}
          </p>
        </div>
      )}

      {/* Meta information */}
      <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600 space-y-1">
        <p>
          <strong>ID:</strong> {location.id}
        </p>
        <p>
          <strong>Criado em:</strong>{' '}
          {new Date(location.created_at).toLocaleString('pt-BR')}
        </p>
        <p>
          <strong>Última atualização:</strong>{' '}
          {new Date(location.updated_at).toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
