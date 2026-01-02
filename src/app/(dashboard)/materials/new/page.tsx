'use client';

import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { createMaterial } from '@/lib/materials';
import { MaterialForm } from '@/components/forms/MaterialForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateMaterialInput } from '@/lib/validations/materials';
import { useState, useEffect } from 'react';

export default function NewMaterialPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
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

  const handleSubmit = async (data: CreateMaterialInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await createMaterial(orgId, data);
      router.push('/dashboard/materials');
    } catch (error) {
      console.error('Error creating material:', error);
      throw error;
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authLoading || !orgId) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/materials" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Materiais
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">Criar Novo Material</h1>
        <p className="text-gray-600 mt-2">
          Adicione um novo material ao seu catálogo de insumos
        </p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <MaterialForm
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Criar Material"
        />
      </div>
    </div>
  );
}
