'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { getAssets, deleteAsset, searchAssets } from '@/lib/assets';
import { getLocations } from '@/lib/locations';
import { Button } from '@/components/ui/Button';
import type { Database } from '@/types/database.types';

type Asset = Database['public']['Tables']['assets']['Row'];
type Client = Database['public']['Tables']['clients']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];

export default function ClientAssetsPage() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const clientId = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [filteredAssets, setFilteredAssets] = useState<Asset[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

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
    const fetchClientAndAssets = async () => {
      if (!orgId) return;

      setIsLoading(true);
      setError(null);

      try {
        // Fetch client info
        const supabase = createClient();
        const { data: clientData, error: clientError } = await (supabase as any)
          .from('clients')
          .select('*')
          .eq('id', clientId)
          .eq('organization_id', orgId)
          .single();

        if (clientError) throw clientError;
        setClient(clientData as Client);

        // Fetch assets
        const assetsData = await getAssets(orgId, clientId);
        setAssets(assetsData);

        // Fetch locations for reference
        const locationsData = await getLocations(orgId, clientId);
        setLocations(locationsData);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar dados';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchClientAndAssets();
  }, [orgId, clientId]);

  // Filter and search
  useEffect(() => {
    let filtered = [...assets];

    // Status filter
    if (statusFilter !== 'all') {
      const isActive = statusFilter === 'active';
      filtered = filtered.filter((a) => a.is_active === isActive);
    }

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (a) =>
          a.asset_type.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (a.brand?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
          (a.model?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
          (a.serial_number?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
      );
    }

    setFilteredAssets(filtered);
  }, [assets, searchQuery, statusFilter]);

  const handleDelete = async (assetId: string) => {
    if (!orgId) return;

    try {
      await deleteAsset(assetId, clientId, orgId);
      setAssets(assets.filter((a) => a.id !== assetId));
      setDeleteConfirm(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao deletar ativo';
      setError(message);
    }
  };

  const getLocationName = (locationId: string | null): string => {
    if (!locationId) return '-';
    const location = locations.find((l) => l.id === locationId);
    return location?.name || 'Local não encontrado';
  };

  if (authLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="mb-2">
            <Link href="/dashboard/clients" className="text-blue-600 hover:text-blue-700 text-sm">
              ← Voltar para Clientes
            </Link>
          </div>
          <h1 className="text-3xl font-bold text-gray-900">Ativos/Equipamentos</h1>
          {client && (
            <p className="text-gray-600 mt-1">
              Gerenciando ativos de <strong>{client.name}</strong>
            </p>
          )}
        </div>
        <Link href={`/dashboard/clients/${clientId}/assets/new`}>
          <Button>+ Novo Ativo</Button>
        </Link>
      </div>

      {/* Error */}
      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Filters */}
      <div className="bg-white rounded-lg shadow p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <input
            type="text"
            placeholder="Buscar ativos (tipo, marca, modelo, série)..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Todos</option>
            <option value="active">Ativos</option>
            <option value="inactive">Inativos</option>
          </select>
        </div>

        <p className="text-sm text-gray-600">
          Mostrando <strong>{filteredAssets.length}</strong> de{' '}
          <strong>{assets.length}</strong> ativos
        </p>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Carregando ativos...</p>
        </div>
      ) : filteredAssets.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 text-lg">
            {assets.length === 0
              ? 'Nenhum ativo cadastrado. Comece adicionando um!'
              : 'Nenhum ativo encontrado com esses filtros.'}
          </p>
          {assets.length === 0 && (
            <Link href={`/dashboard/clients/${clientId}/assets/new`} className="mt-4 inline-block">
              <Button>Criar Primeiro Ativo</Button>
            </Link>
          )}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Marca
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Modelo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Número de Série
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Local
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredAssets.map((asset) => (
                  <tr key={asset.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                        {asset.asset_type}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {asset.brand || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {asset.model || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {asset.serial_number || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {getLocationName(asset.location_id)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          asset.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {asset.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <Link href={`/dashboard/clients/${clientId}/assets/${asset.id}`}>
                        <Button variant="secondary" size="sm">
                          Editar
                        </Button>
                      </Link>
                      <button
                        onClick={() => setDeleteConfirm(asset.id)}
                        className="px-3 py-1 text-red-600 hover:bg-red-50 rounded transition-colors text-sm font-medium"
                      >
                        Deletar
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">
              Confirmar exclusão?
            </h3>
            <p className="text-gray-600">
              Tem certeza que deseja deletar este ativo? Esta ação não pode ser desfeita.
            </p>
            <div className="flex gap-3 justify-end">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={() => handleDelete(deleteConfirm)}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Deletar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
