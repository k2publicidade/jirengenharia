'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { getWorkOrders, deleteWorkOrder } from '@/lib/work-orders';
import { Button } from '@/components/ui/Button';
import { WORK_ORDER_STATUS, WORK_ORDER_PRIORITY } from '@/lib/validations/work-orders';
import type { Database } from '@/types/database.types';

type WorkOrder = Database['public']['Tables']['work_orders']['Row'];
type Client = Database['public']['Tables']['clients']['Row'];
type Service = Database['public']['Tables']['services']['Row'];

export default function WorkOrdersPage() {
  const { user, loading: authLoading } = useAuth();
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [filteredWorkOrders, setFilteredWorkOrders] = useState<WorkOrder[]>([]);
  const [clients, setClients] = useState<Record<string, Client>>({});
  const [services, setServices] = useState<Record<string, Service>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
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

        // Fetch work orders
        const wos = await getWorkOrders(orgId);
        setWorkOrders(wos);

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
    let filtered = [...workOrders];

    // Status filter
    if (statusFilter !== 'all') {
      filtered = filtered.filter((wo) => wo.status === statusFilter);
    }

    // Priority filter
    if (priorityFilter !== 'all') {
      filtered = filtered.filter((wo) => wo.priority === priorityFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter((wo) =>
        wo.wo_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        wo.description?.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }

    setFilteredWorkOrders(filtered);
  }, [workOrders, searchQuery, statusFilter, priorityFilter]);

  const handleDelete = async (woId: string) => {
    if (!orgId) return;

    try {
      await deleteWorkOrder(woId, orgId);
      setWorkOrders(workOrders.filter((wo) => wo.id !== woId));
      setDeleteConfirm(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao deletar OS';
      setError(message);
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'created':
        return 'bg-gray-100 text-gray-800';
      case 'scheduled':
        return 'bg-blue-100 text-blue-800';
      case 'in_progress':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getPriorityBadgeColor = (priority: string) => {
    switch (priority) {
      case 'low':
        return 'bg-blue-100 text-blue-800';
      case 'medium':
        return 'bg-gray-100 text-gray-800';
      case 'high':
        return 'bg-orange-100 text-orange-800';
      case 'urgent':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getStatusLabel = (status: string) => {
    return WORK_ORDER_STATUS.find((s) => s.value === status)?.label || status;
  };

  const getPriorityLabel = (priority: string) => {
    return WORK_ORDER_PRIORITY.find((p) => p.value === priority)?.label || priority;
  };

  if (authLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Ordens de Serviço</h1>
          <p className="text-gray-600 mt-1">Gerenciamento de OS e alocação de profissionais</p>
        </div>
        <Link href="/dashboard/work-orders/new">
          <Button>+ Nova OS</Button>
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <input
            type="text"
            placeholder="Buscar por número OS ou descrição..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Todos os Status</option>
            {WORK_ORDER_STATUS.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>

          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Todas as Prioridades</option>
            {WORK_ORDER_PRIORITY.map((priority) => (
              <option key={priority.value} value={priority.value}>
                {priority.label}
              </option>
            ))}
          </select>
        </div>

        <p className="text-sm text-gray-600">
          Mostrando <strong>{filteredWorkOrders.length}</strong> de{' '}
          <strong>{workOrders.length}</strong> OS
        </p>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Carregando OS...</p>
        </div>
      ) : filteredWorkOrders.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 text-lg">
            {workOrders.length === 0
              ? 'Nenhuma OS cadastrada. Comece criando uma!'
              : 'Nenhuma OS encontrada com esses filtros.'}
          </p>
          {workOrders.length === 0 && (
            <Link href="/dashboard/work-orders/new" className="mt-4 inline-block">
              <Button>Criar Primeira OS</Button>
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
                    OS Nº
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Cliente
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Serviço
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Status
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Prioridade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Ações
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredWorkOrders.map((wo) => (
                  <tr key={wo.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-semibold text-blue-600">
                      {wo.wo_number}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {clients[wo.client_id]?.name || 'Cliente não encontrado'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {services[wo.service_id]?.name || 'Serviço não encontrado'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getStatusBadgeColor(wo.status)}`}>
                        {getStatusLabel(wo.status)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${getPriorityBadgeColor(wo.priority)}`}>
                        {getPriorityLabel(wo.priority)}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <Link href={`/dashboard/work-orders/${wo.id}`}>
                        <Button variant="secondary" size="sm">
                          Ver Detalhes
                        </Button>
                      </Link>
                      <button
                        onClick={() => setDeleteConfirm(wo.id)}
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
              Tem certeza que deseja deletar esta OS? Esta ação não pode ser desfeita.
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
