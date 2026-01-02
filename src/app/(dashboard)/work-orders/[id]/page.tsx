'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { getWorkOrderById, updateWorkOrderStatus, updateChecklistItem, logMaterialConsumption, reassignProfessionals } from '@/lib/work-orders';
import { createClient } from '@/lib/supabase/client';
import type { UpdateWorkOrderStatusInput } from '@/lib/validations/work-orders';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/Button';

type WorkOrder = Database['public']['Tables']['work_orders']['Row'];
type Client = Database['public']['Tables']['clients']['Row'];
type Service = Database['public']['Tables']['services']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];
type Asset = Database['public']['Tables']['assets']['Row'];
type Professional = Database['public']['Tables']['professionals']['Row'];
type WorkOrderChecklist = Database['public']['Tables']['work_order_checklists']['Row'];
type WorkOrderMaterial = Database['public']['Tables']['work_order_materials']['Row'];
type Material = Database['public']['Tables']['materials']['Row'];

const STATUS_TRANSITIONS: Record<string, string[]> = {
  created: ['scheduled', 'cancelled'],
  scheduled: ['in_progress', 'created', 'cancelled'],
  in_progress: ['completed', 'scheduled'],
  completed: [],
  cancelled: [],
};

export default function WorkOrderDetailPage() {
  const router = useRouter();
  const params = useParams();
  const workOrderId = params.id as string;
  const { user, loading: authLoading } = useAuth();

  const [workOrder, setWorkOrder] = useState<WorkOrder | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [service, setService] = useState<Service | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [asset, setAsset] = useState<Asset | null>(null);
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [assignedProfIds, setAssignedProfIds] = useState<string[]>([]);
  const [allProfessionals, setAllProfessionals] = useState<Professional[]>([]);
  const [checklists, setChecklists] = useState<WorkOrderChecklist[]>([]);
  const [materials, setMaterials] = useState<Material[]>([]);
  const [consumedMaterials, setConsumedMaterials] = useState<WorkOrderMaterial[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orgId, setOrgId] = useState<string | null>(null);

  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showMaterialModal, setShowMaterialModal] = useState(false);
  const [selectedMaterialId, setSelectedMaterialId] = useState('');
  const [selectedMaterialQty, setSelectedMaterialQty] = useState('');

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
        const woData = await getWorkOrderById(workOrderId, orgId);

        setWorkOrder(woData.workOrder);
        setChecklists(woData.checklists);
        setConsumedMaterials(woData.materials);

        // Fetch client
        const { data: clientData } = await (supabase as any)
          .from('clients')
          .select('*')
          .eq('id', woData.workOrder.client_id)
          .eq('organization_id', orgId)
          .single();
        setClient(clientData);

        // Fetch service
        const { data: serviceData } = await (supabase as any)
          .from('services')
          .select('*')
          .eq('id', woData.workOrder.service_id)
          .eq('organization_id', orgId)
          .single();
        setService(serviceData);

        // Fetch location
        const { data: locData } = await (supabase as any)
          .from('client_locations')
          .select('*')
          .eq('id', woData.workOrder.location_id)
          .eq('organization_id', orgId)
          .single();
        setLocation(locData);

        // Fetch asset if present
        if (woData.workOrder.asset_id) {
          const { data: assetData } = await (supabase as any)
            .from('assets')
            .select('*')
            .eq('id', woData.workOrder.asset_id)
            .eq('organization_id', orgId)
            .single();
          setAsset(assetData);
        }

        // Fetch all professionals
        const { data: profData } = await (supabase as any)
          .from('professionals')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);
        setAllProfessionals(profData || []);

        // Fetch assigned professionals
        const profIds = woData.assignments.map((a: any) => a.professional_id);
        setAssignedProfIds(profIds);
        const assignedProfs = (profData || []).filter((p: Professional) => profIds.includes(p.id));
        setProfessionals(assignedProfs);

        // Fetch materials
        const { data: matData } = await (supabase as any)
          .from('materials')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);
        setMaterials(matData || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar dados';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [orgId, workOrderId]);

  const handleStatusChange = async (newStatus: string) => {
    if (!workOrder || !orgId) return;

    setIsSubmitting(true);

    try {
      const input: UpdateWorkOrderStatusInput = { status: newStatus as any };
      await updateWorkOrderStatus(workOrder.id, orgId, input, user!.id);

      // Update local state
      setWorkOrder({ ...workOrder, status: newStatus as any });
      setShowStatusMenu(false);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao atualizar status';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleChecklistToggle = async (checklistId: string, isChecked: boolean) => {
    if (!orgId) return;

    try {
      await updateChecklistItem(checklistId, workOrderId, orgId, isChecked, user?.id);

      // Update local state
      setChecklists(
        checklists.map((c) =>
          c.id === checklistId
            ? { ...c, is_checked: isChecked }
            : c
        )
      );
    } catch (err) {
      console.error('Error updating checklist:', err);
    }
  };

  const handleAddMaterial = async () => {
    if (!selectedMaterialId || !selectedMaterialQty || !workOrder || !orgId) return;

    setIsSubmitting(true);

    try {
      await logMaterialConsumption(
        workOrder.id,
        orgId,
        [{
          material_id: selectedMaterialId,
          quantity_used: parseFloat(selectedMaterialQty),
        }],
        user!.id
      );

      // Refresh consumed materials
      const woData = await getWorkOrderById(workOrderId, orgId);
      setConsumedMaterials(woData.materials);

      setShowMaterialModal(false);
      setSelectedMaterialId('');
      setSelectedMaterialQty('');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao lançar material';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReassignProfessionals = async (newProfIds: string[]) => {
    if (!workOrder || !orgId) return;

    setIsSubmitting(true);

    try {
      await reassignProfessionals(workOrder.id, orgId, newProfIds, user!.id);
      setAssignedProfIds(newProfIds);
      const assignedProfs = allProfessionals.filter((p) => newProfIds.includes(p.id));
      setProfessionals(assignedProfs);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao reallocar profissionais';
      setError(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: Record<string, string> = {
      created: 'Criado',
      scheduled: 'Agendado',
      in_progress: 'Em Execução',
      completed: 'Concluído',
      cancelled: 'Cancelado',
    };
    return labels[status] || status;
  };

  const getStatusColor = (status: string) => {
    const colors: Record<string, string> = {
      created: 'bg-gray-100 text-gray-800',
      scheduled: 'bg-blue-100 text-blue-800',
      in_progress: 'bg-yellow-100 text-yellow-800',
      completed: 'bg-green-100 text-green-800',
      cancelled: 'bg-red-100 text-red-800',
    };
    return colors[status] || 'bg-gray-100 text-gray-800';
  };

  if (authLoading || isLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  if (!workOrder) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/dashboard/work-orders" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para OS
        </Link>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">OS não encontrada</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/work-orders" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para OS
        </Link>
        <div className="flex justify-between items-start mt-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">{workOrder.wo_number}</h1>
            <p className="text-gray-600 mt-2">{workOrder.description}</p>
          </div>
          <div className="flex gap-2 items-center">
            <span className={`px-4 py-2 rounded-full text-sm font-semibold ${getStatusColor(workOrder.status)}`}>
              {getStatusLabel(workOrder.status)}
            </span>
            {STATUS_TRANSITIONS[workOrder.status]?.length > 0 && (
              <div className="relative">
                <button
                  onClick={() => setShowStatusMenu(!showStatusMenu)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
                >
                  Alterar Status
                </button>
                {showStatusMenu && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg z-10">
                    {STATUS_TRANSITIONS[workOrder.status].map((status) => (
                      <button
                        key={status}
                        onClick={() => handleStatusChange(status)}
                        disabled={isSubmitting}
                        className="w-full text-left px-4 py-2 hover:bg-gray-100 text-sm text-gray-700 first:rounded-t-lg last:rounded-b-lg"
                      >
                        {getStatusLabel(status)}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Key Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-600 font-medium">Cliente</p>
          <p className="text-lg font-semibold text-blue-900 mt-1">{client?.name}</p>
        </div>

        <div className="bg-green-50 rounded-lg p-4">
          <p className="text-sm text-green-600 font-medium">Serviço</p>
          <p className="text-lg font-semibold text-green-900 mt-1">{service?.name}</p>
        </div>

        <div className="bg-purple-50 rounded-lg p-4">
          <p className="text-sm text-purple-600 font-medium">Local</p>
          <p className="text-lg font-semibold text-purple-900 mt-1">{location?.name}</p>
        </div>

        {asset && (
          <div className="bg-orange-50 rounded-lg p-4">
            <p className="text-sm text-orange-600 font-medium">Ativo</p>
            <p className="text-lg font-semibold text-orange-900 mt-1">
              {asset.asset_type} {asset.brand && `- ${asset.brand}`}
            </p>
          </div>
        )}
      </div>

      {/* Professionals */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Profissionais Alocados</h2>
        </div>

        {professionals.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {professionals.map((prof) => (
              <div key={prof.id} className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <p className="font-semibold text-gray-900">{prof.full_name}</p>
                <p className="text-sm text-gray-600 mt-1">{prof.specialty}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 text-sm">Nenhum profissional alocado</p>
        )}
      </div>

      {/* Checklist */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Checklist de Execução</h2>

        {checklists.length > 0 ? (
          <div className="space-y-3">
            {checklists.map((item) => (
              <div key={item.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <input
                  type="checkbox"
                  checked={item.is_checked}
                  onChange={(e) => handleChecklistToggle(item.id, e.target.checked)}
                  className="w-5 h-5 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className={item.is_checked ? 'text-gray-400 line-through' : 'text-gray-700'}>
                  {item.item}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-gray-600 text-sm">Nenhum item no checklist</p>
        )}
      </div>

      {/* Materials Consumed */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Materiais Consumidos</h2>
          {workOrder.status === 'in_progress' && (
            <button
              onClick={() => setShowMaterialModal(true)}
              className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
            >
              + Lançar Material
            </button>
          )}
        </div>

        {consumedMaterials.length > 0 ? (
          <div className="space-y-3">
            {consumedMaterials.map((consumed) => {
              const mat = materials.find((m) => m.id === consumed.material_id);
              return (
                <div key={consumed.id} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <div>
                    <p className="font-medium text-gray-900">{mat?.name}</p>
                    <p className="text-sm text-gray-600">{consumed.quantity_used} {mat?.unit}</p>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-gray-600 text-sm">Nenhum material lançado</p>
        )}
      </div>

      {/* Material Modal */}
      {showMaterialModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-sm w-full p-6 space-y-4">
            <h3 className="text-lg font-semibold text-gray-900">Lançar Material Consumido</h3>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Material</label>
              <select
                value={selectedMaterialId}
                onChange={(e) => setSelectedMaterialId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">Selecione um material</option>
                {materials.map((mat) => (
                  <option key={mat.id} value={mat.id}>
                    {mat.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Quantidade</label>
              <input
                type="number"
                step="0.01"
                value={selectedMaterialQty}
                onChange={(e) => setSelectedMaterialQty(e.target.value)}
                placeholder="Ex: 5"
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-3 justify-end pt-4">
              <button
                onClick={() => setShowMaterialModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleAddMaterial}
                disabled={isSubmitting || !selectedMaterialId || !selectedMaterialQty}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                Adicionar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Metadata */}
      <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600 space-y-1">
        <p>
          <strong>ID:</strong> {workOrder.id}
        </p>
        <p>
          <strong>Criado em:</strong> {new Date(workOrder.created_at).toLocaleString('pt-BR')}
        </p>
        <p>
          <strong>Última atualização:</strong> {new Date(workOrder.updated_at).toLocaleString('pt-BR')}
        </p>
        {workOrder.scheduled_date && (
          <p>
            <strong>Data Agendada:</strong> {new Date(workOrder.scheduled_date).toLocaleDateString('pt-BR')}
          </p>
        )}
      </div>
    </div>
  );
}
