'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { getLocations, deleteLocation, searchLocations } from '@/lib/locations';
import { Button } from '@/components/ui/Button';
import type { Database } from '@/types/database.types';

type Location = Database['public']['Tables']['client_locations']['Row'];
type Client = Database['public']['Tables']['clients']['Row'];

export default function ClientLocationsPage() {
  const { user, loading: authLoading } = useAuth();
  const params = useParams();
  const clientId = params.id as string;

  const [client, setClient] = useState<Client | null>(null);
  const [locations, setLocations] = useState<Location[]>([]);
  const [filteredLocations, setFilteredLocations] = useState<Location[]>([]);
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
    const fetchClientAndLocations = async () => {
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

    fetchClientAndLocations();
  }, [orgId, clientId]);

  // Filter and search
  useEffect(() => {
    let filtered = [...locations];

    // Status filter
    if (statusFilter !== 'all') {
      const isActive = statusFilter === 'active';
      filtered = filtered.filter((l) => l.is_active === isActive);
    }

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (l) =>
          l.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (l.contact_person?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false) ||
          (l.contact_phone?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
      );
    }

    setFilteredLocations(filtered);
  }, [locations, searchQuery, statusFilter]);

  const handleDelete = async (locationId: string) => {
    if (!orgId) return;

    try {
      await deleteLocation(locationId, clientId, orgId);
      setLocations(locations.filter((l) => l.id !== locationId));
      setDeleteConfirm(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao deletar local';
      setError(message);
    }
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
          <h1 className="text-3xl font-bold text-gray-900">
            Locais de Atendimento
          </h1>
          {client && (
            <p className="text-gray-600 mt-1">
              Gerenciando locais de <strong>{client.name}</strong>
            </p>
          )}
        </div>
        <Link href={`/dashboard/clients/${clientId}/locations/new`}>
          <Button>+ Novo Local</Button>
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
            placeholder="Buscar locais (nome, contato)..."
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
          Mostrando <strong>{filteredLocations.length}</strong> de{' '}
          <strong>{locations.length}</strong> locais
        </p>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Carregando locais...</p>
        </div>
      ) : filteredLocations.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 text-lg">
            {locations.length === 0
              ? 'Nenhum local cadastrado. Comece adicionando um!'
              : 'Nenhum local encontrado com esses filtros.'}
          </p>
          {locations.length === 0 && (
            <Link
              href={`/dashboard/clients/${clientId}/locations/new`}
              className="mt-4 inline-block"
            >
              <Button>Criar Primeiro Local</Button>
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
                    Nome do Local
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Contato
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Telefone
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
                {filteredLocations.map((location) => (
                  <tr key={location.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {location.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {location.contact_person || '-'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {location.contact_phone ? (
                        <a
                          href={`tel:${location.contact_phone}`}
                          className="text-blue-600 hover:text-blue-700 hover:underline"
                        >
                          {location.contact_phone}
                        </a>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          location.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {location.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <Link
                        href={`/dashboard/clients/${clientId}/locations/${location.id}`}
                      >
                        <Button variant="secondary" size="sm">
                          Editar
                        </Button>
                      </Link>
                      <button
                        onClick={() => setDeleteConfirm(location.id)}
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
              Tem certeza que deseja deletar este local? Esta ação não pode ser desfeita.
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
