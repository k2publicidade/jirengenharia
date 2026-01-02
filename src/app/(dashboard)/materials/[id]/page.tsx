'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { updateMaterial, getMaterialById } from '@/lib/materials';
import { MaterialForm } from '@/components/forms/MaterialForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateMaterialInput } from '@/lib/validations/materials';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type Material = Database['public']['Tables']['materials']['Row'];

export default function EditMaterialPage() {
  const router = useRouter();
  const params = useParams();
  const materialId = params.id as string;
  const { user, loading: authLoading } = useAuth();
  const [material, setMaterial] = useState<Material | null>(null);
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
    const fetchMaterial = async () => {
      if (!orgId) return;

      setIsLoading(true);
      setError(null);

      try {
        const data = await getMaterialById(materialId, orgId);
        setMaterial(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar material';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    if (orgId) {
      fetchMaterial();
    }
  }, [materialId, orgId]);

  const handleSubmit = async (data: CreateMaterialInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await updateMaterial(materialId, orgId, data);
      router.push('/dashboard/materials');
    } catch (error) {
      console.error('Error updating material:', error);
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
        <Link href="/dashboard/materials" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Materiais
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!material) {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Link href="/dashboard/materials" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Materiais
        </Link>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">Material não encontrado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/materials" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Materiais
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">
          Editar Material: {material.name}
        </h1>
        <p className="text-gray-600 mt-2">
          Atualize os detalhes deste material
        </p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <MaterialForm
          initialData={material}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Salvar Alterações"
        />
      </div>

      {/* Stock Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-600 font-medium">Estoque Atual</p>
          <p className="text-3xl font-bold text-blue-900 mt-1">
            {material.current_stock.toFixed(2)}
          </p>
          <p className="text-xs text-blue-600 mt-2">{material.unit}</p>
        </div>

        <div className={`rounded-lg p-4 ${
          material.current_stock < material.minimum_stock
            ? 'bg-red-50'
            : 'bg-green-50'
        }`}>
          <p className={`text-sm font-medium ${
            material.current_stock < material.minimum_stock
              ? 'text-red-600'
              : 'text-green-600'
          }`}>
            Status de Estoque
          </p>
          <p className={`text-2xl font-bold mt-1 ${
            material.current_stock < material.minimum_stock
              ? 'text-red-900'
              : 'text-green-900'
          }`}>
            {material.current_stock < material.minimum_stock
              ? '⚠️ Abaixo do Mínimo'
              : '✓ Em Ordem'}
          </p>
          <p className={`text-xs mt-2 ${
            material.current_stock < material.minimum_stock
              ? 'text-red-600'
              : 'text-green-600'
          }`}>
            Mínimo: {material.minimum_stock.toFixed(2)} {material.unit}
          </p>
        </div>
      </div>

      {/* Meta information */}
      <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600 space-y-1">
        <p>
          <strong>ID:</strong> {material.id}
        </p>
        <p>
          <strong>Criado em:</strong> {new Date(material.created_at).toLocaleString('pt-BR')}
        </p>
        <p>
          <strong>Última atualização:</strong> {new Date(material.updated_at).toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
