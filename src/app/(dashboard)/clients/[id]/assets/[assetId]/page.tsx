'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { updateAsset, getAssetById } from '@/lib/assets';
import { getLocations } from '@/lib/locations';
import { AssetForm } from '@/components/forms/AssetForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateAssetInput } from '@/lib/validations/assets';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type Asset = Database['public']['Tables']['assets']['Row'];
type Client = Database['public']['Tables']['clients']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];

export default function EditAssetPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = params.id as string;
  const assetId = params.assetId as string;
  const { user, loading: authLoading } = useAuth();
  const [asset, setAsset] = useState<Asset | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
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
    const fetchClientAssetAndLocations = async () => {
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

        // Fetch asset
        const assetData = await getAssetById(assetId, clientId, orgId);
        setAsset(assetData);

        // Fetch locations
        const locationsData = await getLocations(orgId, clientId);
        setLocations(locationsData);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar dados';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchClientAssetAndLocations();
  }, [orgId, clientId, assetId]);

  const handleSubmit = async (data: CreateAssetInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await updateAsset(assetId, clientId, orgId, data);
      router.push(`/dashboard/clients/${clientId}/assets`);
    } catch (error) {
      console.error('Error updating asset:', error);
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
          href={`/dashboard/clients/${clientId}/assets`}
          className="text-blue-600 hover:text-blue-700 text-sm"
        >
          ← Voltar para Ativos
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!asset) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Link
          href={`/dashboard/clients/${clientId}/assets`}
          className="text-blue-600 hover:text-blue-700 text-sm"
        >
          ← Voltar para Ativos
        </Link>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">Ativo não encontrado</p>
        </div>
      </div>
    );
  }

  const getLocationName = (locationId: string | null): string => {
    if (!locationId) return 'Nenhum local específico';
    const location = locations.find((l) => l.id === locationId);
    return location?.name || 'Local não encontrado';
  };

  const isWarrantyExpired = asset.warranty_expiration
    ? new Date(asset.warranty_expiration) < new Date()
    : false;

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
        <h1 className="text-3xl font-bold text-gray-900 mt-4">
          Editar Ativo: {asset.asset_type}
        </h1>
        {client && (
          <p className="text-gray-600 mt-2">
            Editando ativo de <strong>{client.name}</strong>
          </p>
        )}
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <AssetForm
          initialData={asset}
          locations={locations}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Salvar Alterações"
        />
      </div>

      {/* Asset Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {asset.brand && (
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-600 font-medium">Marca</p>
            <p className="text-lg font-semibold text-blue-900 mt-1">{asset.brand}</p>
          </div>
        )}

        {asset.model && (
          <div className="bg-blue-50 rounded-lg p-4">
            <p className="text-sm text-blue-600 font-medium">Modelo</p>
            <p className="text-lg font-semibold text-blue-900 mt-1">{asset.model}</p>
          </div>
        )}

        {asset.serial_number && (
          <div className="bg-green-50 rounded-lg p-4">
            <p className="text-sm text-green-600 font-medium">Número de Série</p>
            <p className="text-lg font-semibold text-green-900 mt-1 break-all">
              {asset.serial_number}
            </p>
          </div>
        )}

        <div className="bg-purple-50 rounded-lg p-4">
          <p className="text-sm text-purple-600 font-medium">Local</p>
          <p className="text-lg font-semibold text-purple-900 mt-1">
            {getLocationName(asset.location_id)}
          </p>
        </div>
      </div>

      {/* Dates Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {asset.installation_date && (
          <div className="bg-indigo-50 rounded-lg p-4">
            <p className="text-sm text-indigo-600 font-medium">Data de Instalação</p>
            <p className="text-lg font-semibold text-indigo-900 mt-1">
              {new Date(asset.installation_date).toLocaleDateString('pt-BR')}
            </p>
          </div>
        )}

        {asset.warranty_expiration && (
          <div
            className={`rounded-lg p-4 ${
              isWarrantyExpired
                ? 'bg-red-50'
                : 'bg-orange-50'
            }`}
          >
            <p className={`text-sm font-medium ${
              isWarrantyExpired
                ? 'text-red-600'
                : 'text-orange-600'
            }`}>
              Validade da Garantia
            </p>
            <p className={`text-lg font-semibold mt-1 ${
              isWarrantyExpired
                ? 'text-red-900'
                : 'text-orange-900'
            }`}>
              {new Date(asset.warranty_expiration).toLocaleDateString('pt-BR')}
            </p>
            {isWarrantyExpired && (
              <p className="text-xs text-red-600 mt-2">⚠️ Garantia expirada</p>
            )}
          </div>
        )}
      </div>

      {/* Notes */}
      {asset.notes && (
        <div className="bg-yellow-50 rounded-lg p-4">
          <p className="text-sm text-yellow-600 font-medium">Notas</p>
          <p className="text-base text-yellow-900 mt-1 whitespace-pre-wrap">{asset.notes}</p>
        </div>
      )}

      {/* Meta information */}
      <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600 space-y-1">
        <p>
          <strong>ID:</strong> {asset.id}
        </p>
        <p>
          <strong>Tipo:</strong> {asset.asset_type}
        </p>
        <p>
          <strong>Criado em:</strong> {new Date(asset.created_at).toLocaleString('pt-BR')}
        </p>
        <p>
          <strong>Última atualização:</strong> {new Date(asset.updated_at).toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
