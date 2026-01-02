'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { createMaintenancePlan } from '@/lib/maintenance-plans';
import { MaintenancePlanForm } from '@/components/forms/MaintenancePlanForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateMaintenancePlanInput } from '@/lib/validations/maintenance-plans';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type Client = Database['public']['Tables']['clients']['Row'];
type Service = Database['public']['Tables']['services']['Row'];
type Location = Database['public']['Tables']['client_locations']['Row'];
type Asset = Database['public']['Tables']['assets']['Row'];

export default function NewMaintenancePlanPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [services, setServices] = useState<Service[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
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
    const fetchData = async () => {
      if (!orgId) return;

      setIsLoading(true);

      try {
        const supabase = createClient();

        // Fetch clients
        const { data: clientsData, error: clientsError } = await (supabase as any)
          .from('clients')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);

        if (clientsError) throw clientsError;
        setClients(clientsData || []);

        // Fetch services
        const { data: servicesData, error: servicesError } = await (supabase as any)
          .from('services')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);

        if (servicesError) throw servicesError;
        setServices(servicesData || []);

        // Fetch all locations and assets for the form
        const { data: locationsData, error: locationsError } = await (supabase as any)
          .from('client_locations')
          .select('*')
          .eq('organization_id', orgId);

        if (locationsError) throw locationsError;
        setLocations(locationsData || []);

        const { data: assetsData, error: assetsError } = await (supabase as any)
          .from('assets')
          .select('*')
          .eq('organization_id', orgId)
          .eq('is_active', true);

        if (assetsError) throw assetsError;
        setAssets(assetsData || []);
      } catch (err) {
        console.error('Error fetching data:', err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [orgId]);

  const handleSubmit = async (data: CreateMaintenancePlanInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await createMaintenancePlan(orgId, data);
      router.push('/dashboard/maintenance-plans');
    } catch (error) {
      console.error('Error creating maintenance plan:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || isLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/maintenance-plans" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Planos
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">Criar Novo Plano de Manutenção</h1>
        <p className="text-gray-600 mt-2">
          Crie um novo plano de manutenção preventiva recorrente para gerar OS automaticamente
        </p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <MaintenancePlanForm
          clients={clients}
          locations={locations}
          services={services}
          assets={assets}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Criar Plano"
        />
      </div>
    </div>
  );
}
