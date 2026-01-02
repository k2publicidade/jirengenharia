'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { updateProfessional, getProfessionalById } from '@/lib/professionals';
import { ProfessionalForm } from '@/components/forms/ProfessionalForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateProfessionalInput } from '@/lib/validations/professionals';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type Professional = Database['public']['Tables']['professionals']['Row'];

export default function EditProfessionalPage() {
  const router = useRouter();
  const params = useParams();
  const professionalId = params.id as string;
  const { user, loading: authLoading } = useAuth();
  const [professional, setProfessional] = useState<Professional | null>(null);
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
    const fetchProfessional = async () => {
      if (!orgId) return;

      setIsLoading(true);
      setError(null);

      try {
        const data = await getProfessionalById(professionalId, orgId);
        setProfessional(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar profissional';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    if (orgId) {
      fetchProfessional();
    }
  }, [professionalId, orgId]);

  const handleSubmit = async (data: CreateProfessionalInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await updateProfessional(professionalId, orgId, data);
      router.push('/dashboard/professionals');
    } catch (error) {
      console.error('Error updating professional:', error);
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
      <div className="max-w-2xl mx-auto space-y-6">
        <Link href="/dashboard/professionals" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Profissionais
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!professional) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Link href="/dashboard/professionals" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Profissionais
        </Link>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">Profissional não encontrado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/professionals" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Profissionais
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">
          Editar Profissional: {professional.full_name}
        </h1>
        <p className="text-gray-600 mt-2">
          Atualize os detalhes deste profissional
        </p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <ProfessionalForm
          initialData={professional}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Salvar Alterações"
        />
      </div>

      {/* Meta information */}
      <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600 space-y-1">
        <p>
          <strong>ID:</strong> {professional.id}
        </p>
        <p>
          <strong>Criado em:</strong> {new Date(professional.created_at).toLocaleString('pt-BR')}
        </p>
        <p>
          <strong>Última atualização:</strong> {new Date(professional.updated_at).toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
