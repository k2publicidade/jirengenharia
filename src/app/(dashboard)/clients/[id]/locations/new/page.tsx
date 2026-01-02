'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { createLocation } from '@/lib/locations';
import { LocationForm } from '@/components/forms/LocationForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateLocationInput } from '@/lib/validations/locations';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type Client = Database['public']['Tables']['clients']['Row'];

export default function NewLocationPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = params.id as string;
  const { user, loading: authLoading } = useAuth();
  const [client, setClient] = useState<Client | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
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
    const fetchClient = async () => {
      if (!orgId) return;

      setIsLoading(true);

      try {
        const supabase = createClient();
        const { data, error } = await (supabase as any)
          .from('clients')
          .select('*')
          .eq('id', clientId)
          .eq('organization_id', orgId)
          .single();

        if (error) throw error;
        setClient(data as Client);
      } catch (err) {
        console.error('Error fetching client:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchClient();
  }, [orgId, clientId]);

  const handleSubmit = async (data: CreateLocationInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await createLocation(orgId, clientId, data);
      router.push(`/dashboard/clients/${clientId}/locations`);
    } catch (error) {
      console.error('Error creating location:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoading) {
    return <div className="text-center py-12">Carregando...</div>;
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
        <h1 className="text-3xl font-bold text-gray-900 mt-4">Criar Novo Local</h1>
        {client && (
          <p className="text-gray-600 mt-2">
            Adicione um novo local de atendimento para <strong>{client.name}</strong>
          </p>
        )}
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <LocationForm
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Criar Local"
        />
      </div>
    </div>
  );
}
