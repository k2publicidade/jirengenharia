'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { getMaintenancePlans, deleteMaintenancePlan } from '@/lib/maintenance-plans';
import { getFrequencyLabel } from '@/lib/validations/maintenance-plans';
import { Button } from '@/components/ui/Button';
import type { Database } from '@/types/database.types';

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

type Client = Database['public']['Tables']['clients']['Row'];
type Service = Database['public']['Tables']['services']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];

export default function MaintenancePlansPage() {
  const { user, loading: authLoading } = useAuth();
  const [plans, setPlans] = useState<MaintenancePlan[]>([]);
  const [filteredPlans, setFilteredPlans] = useState<MaintenancePlan[]>([]);
  const [clients, setClients] = useState<Record<string, Client>>({});
  const [services, setServices] = useState<Record<string, Service>>({});
  const [locations, setLocations] = useState<Record<string, Location>>({});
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
    const fetchData = async () => {
      if (!orgId) return;

      setIsLoading(true);
      setError(null);

      try {
        const supabase = createClient();

        // Fetch plans
        const plansData = await getMaintenancePlans(orgId);
        setPlans(plansData);

        // Fetch clients
        const { data: clientsData, error: clientsError } = await (supabase as any)
          .from('clients')
          .select('id, name')
          .eq('organization_id', orgId);

        if (clientsError) throw clientsError;

        const clientsMap: Record<string, Client> = {};
        (clientsData || []).forEach((client: Client) => {
          clientsMap[client.id] = client;
        });
        setClients(clientsMap);

        // Fetch services
        const { data: servicesData, error: servicesError } = await (supabase as any)
          .from('services')
          .select('id, name')
          .eq('organization_id', orgId);

        if (servicesError) throw servicesError;

        const servicesMap: Record<string, Service> = {};
        (servicesData || []).forEach((service: Service) => {
          servicesMap[service.id] = service;
        });
        setServices(servicesMap);

        // Fetch locations
        const { data: locationsData, error: locationsError } = await (supabase as any)
          .from('client_locations')
          .select('id, name')
          .eq('organization_id', orgId);

        if (locationsError) throw locationsError;

        const locationsMap: Record<string, Location> = {};
        (locationsData || []).forEach((location: Location) => {
          locationsMap[location.id] = location;
        });
        setLocations(locationsMap);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar dados';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [orgId]);

  // Filter and search
  useEffect(() => {
    let filtered = [...plans];

    // Status filter
    if (statusFilter !== 'all') {
      const isActive = statusFilter === 'active';
      filtered = filtered.filter((p) => p.is_active === isActive);
    }

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter((p) =>
        p.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        clients[p.client_id]?.name?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredPlans(filtered);
  }, [plans, searchQuery, statusFilter, clients]);

  const handleDelete = async (planId: string) => {
    if (!orgId) return;

    try {
      await deleteMaintenancePlan(planId, orgId);
      setPlans(plans.filter((p) => p.id !== planId));
      setDeleteConfirm(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao deletar plano';
      setError(message);
    }
  };

  const isOverdue = (nextDate: string) => {
    return new Date(nextDate) < new Date();
  };

  if (authLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Planos de Manutenção Preventiva</h1>
          <p className="text-gray-600 mt-1">Crie planos recorrentes de manutenção para clientes</p>
        </div>
        <Link href="/dashboard/maintenance-plans/new">
          <Button>+ Novo Plano</Button>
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
            placeholder="Buscar plano ou cliente..."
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
          Mostrando <strong>{filteredPlans.length}</strong> de{' '}
          <strong>{plans.length}</strong> planos
        </p>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Carregando planos...</p>
        </div>
      ) : filteredPlans.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 text-lg">
            {plans.length === 0
              ? 'Nenhum plano cadastrado. Comece criando um!'
              : 'Nenhum plano encontrado com esses filtros.'}
          </p>
          {plans.length === 0 && (
            <Link href="/dashboard/maintenance-plans/new" className="mt-4 inline-block">
              <Button>Criar Primeiro Plano</Button>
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
                    Nome
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Local
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Frequência
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Próxima Execução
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
                {filteredPlans.map((plan) => (
                  <tr
                    key={plan.id}
                    className={`hover:bg-gray-50 transition-colors ${
                      isOverdue(plan.next_execution_date) ? 'bg-red-50' : ''
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {plan.name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {clients[plan.client_id]?.name || 'Cliente não encontrado'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {locations[plan.location_id]?.name || 'Local não encontrado'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      <span className="px-2 py-1 bg-purple-100 text-purple-800 rounded text-xs font-medium">
                        {getFrequencyLabel(plan.frequency)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={
                          isOverdue(plan.next_execution_date)
                            ? 'text-red-700 font-semibold'
                            : 'text-gray-600'
                        }
                      >
                        {new Date(plan.next_execution_date).toLocaleDateString('pt-BR')}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          plan.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {plan.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <Link href={`/dashboard/maintenance-plans/${plan.id}`}>
                        <Button variant="secondary" size="sm">
                          Editar
                        </Button>
                      </Link>
                      <button
                        onClick={() => setDeleteConfirm(plan.id)}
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
            <h3 className="text-lg font-semibold text-gray-900">Confirmar exclusão?</h3>
            <p className="text-gray-600">
              Tem certeza que deseja deletar este plano? Esta ação não pode ser desfeita.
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
