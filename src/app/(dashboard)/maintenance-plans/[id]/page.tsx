'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { getMaintenancePlanById, updateMaintenancePlan } from '@/lib/maintenance-plans';
import { MaintenancePlanForm } from '@/components/forms/MaintenancePlanForm';
import { createClient } from '@/lib/supabase/client';
import { getFrequencyLabel, getFrequencyDays } from '@/lib/validations/maintenance-plans';
import type { CreateMaintenancePlanInput } from '@/lib/validations/maintenance-plans';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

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
type Asset = Database['public']['Tables']['assets']['Row'];

export default function MaintenancePlanDetailPage() {
  const router = useRouter();
  const params = useParams();
  const planId = params.id as string;
  const { user, loading: authLoading } = useAuth();

  const [plan, setPlan] = useState<MaintenancePlan | null>(null);
  const [client, setClient] = useState<Client | null>(null);
  const [service, setService] = useState<Service | null>(null);
  const [location, setLocation] = useState<Location | null>(null);
  const [asset, setAsset] = useState<Asset | null>(null);

  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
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
        const planData = await getMaintenancePlanById(planId, orgId);

        setPlan(planData);

        // Fetch client
        const { data: clientData } = await (supabase as any)
          .from('clients')
          .select('*')
          .eq('id', planData.client_id)
          .eq('organization_id', orgId)
          .single();
        setClient(clientData);

        // Fetch service
        const { data: serviceData } = await (supabase as any)
          .from('services')
          .select('*')
          .eq('id', planData.service_id)
          .eq('organization_id', orgId)
          .single();
        setService(serviceData);

        // Fetch location
        const { data: locData } = await (supabase as any)
          .from('client_locations')
          .select('*')
          .eq('id', planData.location_id)
          .eq('organization_id', orgId)
          .single();
        setLocation(locData);

        // Fetch asset if present
        if (planData.asset_id) {
          const { data: assetData } = await (supabase as any)
            .from('assets')
            .select('*')
            .eq('id', planData.asset_id)
            .eq('organization_id', orgId)
            .single();
          setAsset(assetData);
        }

        // Fetch all clients, services, locations, assets for form
        const { data: clientsData } = await (supabase as any)
          .from('clients')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);
        setClients(clientsData || []);

        const { data: servicesData } = await (supabase as any)
          .from('services')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);
        setServices(servicesData || []);

        const { data: locationsData } = await (supabase as any)
          .from('client_locations')
          .select('*')
          .eq('organization_id', orgId);
        setLocations(locationsData || []);

        const { data: assetsData } = await (supabase as any)
          .from('assets')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);
        setAssets(assetsData || []);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar dados';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [orgId, planId]);

  const handleSubmit = async (data: CreateMaintenancePlanInput) => {
    if (!plan || !orgId) return;

    setIsSubmitting(true);

    try {
      await updateMaintenancePlan(plan.id, orgId, data);
      router.push('/dashboard/maintenance-plans');
    } catch (error) {
      console.error('Error updating maintenance plan:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  const isOverdue = plan && new Date(plan.next_execution_date) < new Date();

  const daysUntilExecution = plan
    ? Math.ceil(
        (new Date(plan.next_execution_date).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
      )
    : 0;

  if (authLoading || isLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  if (!plan) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/dashboard/maintenance-plans" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Planos
        </Link>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">Plano não encontrado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/maintenance-plans" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Planos
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">{plan.name}</h1>
        <p className="text-gray-600 mt-2">{client?.name}</p>
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 text-sm">{error}</p>
        </div>
      )}

      {/* Status Overview */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className={`rounded-lg p-6 ${plan.is_active ? 'bg-green-50' : 'bg-gray-50'}`}>
          <p className={`text-sm font-medium ${plan.is_active ? 'text-green-600' : 'text-gray-600'}`}>
            Status
          </p>
          <p className={`text-2xl font-bold mt-2 ${plan.is_active ? 'text-green-900' : 'text-gray-900'}`}>
            {plan.is_active ? 'Ativo' : 'Inativo'}
          </p>
        </div>

        <div className={`rounded-lg p-6 ${isOverdue ? 'bg-red-50' : 'bg-blue-50'}`}>
          <p className={`text-sm font-medium ${isOverdue ? 'text-red-600' : 'text-blue-600'}`}>
            Próxima Execução
          </p>
          <p className={`text-lg font-semibold mt-2 ${isOverdue ? 'text-red-900' : 'text-blue-900'}`}>
            {new Date(plan.next_execution_date).toLocaleDateString('pt-BR')}
          </p>
          {isOverdue && (
            <p className="text-xs text-red-600 mt-2">⚠️ Vencido - OS deve ser gerada</p>
          )}
          {!isOverdue && (
            <p className="text-xs text-blue-600 mt-2">
              {daysUntilExecution === 0 ? 'Hoje' : `Em ${daysUntilExecution} dias`}
            </p>
          )}
        </div>

        <div className="bg-purple-50 rounded-lg p-6">
          <p className="text-sm font-medium text-purple-600">Frequência</p>
          <p className="text-2xl font-bold mt-2 text-purple-900">
            {getFrequencyLabel(plan.frequency)}
          </p>
          <p className="text-xs text-purple-600 mt-2">
            A cada {getFrequencyDays(plan.frequency)} dias
          </p>
        </div>
      </div>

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

      {/* Information Box */}
      <div className="bg-blue-50 rounded-lg border border-blue-200 p-4">
        <p className="text-sm text-blue-700">
          <strong>ℹ️ Como funciona:</strong> Quando a data de próxima execução chegar, o sistema criará automaticamente uma Ordem de Serviço (OS) para este plano. Após a geração, a data será atualizada com base na frequência definida.
        </p>
      </div>

      {/* Edit Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-xl font-semibold text-gray-900 mb-4">Editar Plano</h2>
        <MaintenancePlanForm
          initialData={plan}
          clients={clients}
          locations={locations}
          services={services}
          assets={assets}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Salvar Alterações"
        />
      </div>

      {/* Metadata */}
      <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600 space-y-1">
        <p>
          <strong>ID:</strong> {plan.id}
        </p>
        <p>
          <strong>Criado em:</strong> {new Date(plan.created_at).toLocaleString('pt-BR')}
        </p>
        <p>
          <strong>Última atualização:</strong> {new Date(plan.updated_at).toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
