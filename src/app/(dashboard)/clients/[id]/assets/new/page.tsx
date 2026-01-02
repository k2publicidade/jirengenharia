'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { createAsset } from '@/lib/assets';
import { getLocations } from '@/lib/locations';
import { AssetForm } from '@/components/forms/AssetForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateAssetInput } from '@/lib/validations/assets';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type Client = Database['public']['Tables']['clients']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];

export default function NewAssetPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = params.id as string;
  const { user, loading: authLoading } = useAuth();
  const [client, setClient] = useState<Client | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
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
    const fetchClientAndLocations = async () => {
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

        // Fetch locations
        const locationsData = await getLocations(orgId, clientId);
        setLocations(locationsData);
      } catch (err) {
        console.error('Error fetching client:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchClientAndLocations();
  }, [orgId, clientId]);

  const handleSubmit = async (data: CreateAssetInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await createAsset(orgId, clientId, data);
      router.push(`/dashboard/clients/${clientId}/assets`);
    } catch (error) {
      console.error('Error creating asset:', error);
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
          href={`/dashboard/clients/${clientId}/assets`}
          className="text-blue-600 hover:text-blue-700 text-sm"
        >
          ← Voltar para Ativos
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">Criar Novo Ativo</h1>
        {client && (
          <p className="text-gray-600 mt-2">
            Adicione um novo ativo/equipamento para <strong>{client.name}</strong>
          </p>
        )}
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <AssetForm
          locations={locations}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Criar Ativo"
        />
      </div>
    </div>
  );
}
