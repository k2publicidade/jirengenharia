'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { createClient } from '@/lib/supabase/client';
import { getProfessionals, deleteProfessional, searchProfessionals } from '@/lib/professionals';
import { Button } from '@/components/ui/Button';
import type { Database } from '@/types/database.types';

type Professional = Database['public']['Tables']['professionals']['Row'];

export default function ProfessionalsPage() {
  const { user, loading: authLoading } = useAuth();
  const [professionals, setProfessionals] = useState<Professional[]>([]);
  const [filteredProfessionals, setFilteredProfessionals] = useState<Professional[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [specialtyFilter, setSpecialtyFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  // Get user's organization from auth (we need to fetch from DB)
  const [orgId, setOrgId] = useState<string | null>(null);

  useEffect(() => {
    const fetchOrgId = async () => {
      if (!user) return;

      // Get user record from DB to get organization_id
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
    const loadProfessionals = async () => {
      if (!orgId) return;

      setIsLoading(true);
      setError(null);

      try {
        const data = await getProfessionals(orgId);
        setProfessionals(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar profissionais';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    loadProfessionals();
  }, [orgId]);

  // Filter and search
  useEffect(() => {
    let filtered = [...professionals];

    // Specialty filter
    if (specialtyFilter !== 'all') {
      filtered = filtered.filter((p) => p.specialty === specialtyFilter);
    }

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(
        (p) =>
          p.full_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          p.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (p.specialty?.toLowerCase().includes(searchQuery.toLowerCase()) ?? false)
      );
    }

    setFilteredProfessionals(filtered);
  }, [professionals, searchQuery, specialtyFilter]);

  const handleDelete = async (professionalId: string) => {
    if (!orgId) return;

    try {
      await deleteProfessional(professionalId, orgId);
      setProfessionals(professionals.filter((p) => p.id !== professionalId));
      setDeleteConfirm(null);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Erro ao deletar profissional';
      setError(message);
    }
  };

  if (authLoading) {
    return <div className="text-center py-12">Carregando...</div>;
  }

  const specialties = [
    { value: 'all', label: 'Todas' },
    { value: 'técnico HVAC', label: 'Técnico HVAC' },
    { value: 'eletricista', label: 'Eletricista' },
    { value: 'encanador', label: 'Encanador' },
    { value: 'soldador', label: 'Soldador' },
    { value: 'instalador', label: 'Instalador' },
    { value: 'manutentor', label: 'Manutentor' },
    { value: 'supervisor', label: 'Supervisor' },
    { value: 'outro', label: 'Outro' },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Profissionais</h1>
          <p className="text-gray-600 mt-1">Gerencie o catálogo de profissionais da sua organização</p>
        </div>
        <Link href="/dashboard/professionals/new">
          <Button>+ Novo Profissional</Button>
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
            placeholder="Buscar profissionais..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />

          <select
            value={specialtyFilter}
            onChange={(e) => setSpecialtyFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            {specialties.map((spec) => (
              <option key={spec.value} value={spec.value}>
                {spec.label}
              </option>
            ))}
          </select>
        </div>

        <p className="text-sm text-gray-600">
          Mostrando <strong>{filteredProfessionals.length}</strong> de{' '}
          <strong>{professionals.length}</strong> profissionais
        </p>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="text-center py-12">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Carregando profissionais...</p>
        </div>
      ) : filteredProfessionals.length === 0 ? (
        <div className="bg-white rounded-lg shadow p-12 text-center">
          <p className="text-gray-600 text-lg">
            {professionals.length === 0
              ? 'Nenhum profissional cadastrado. Comece adicionando um!'
              : 'Nenhum profissional encontrado com esses filtros.'}
          </p>
          {professionals.length === 0 && (
            <Link href="/dashboard/professionals/new" className="mt-4 inline-block">
              <Button>Criar Primeiro Profissional</Button>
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
                    Especialidade
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-700 uppercase tracking-wider">
                    Email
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
                {filteredProfessionals.map((professional) => (
                  <tr key={professional.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                      {professional.full_name}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded text-xs font-medium">
                        {professional.specialty}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {professional.email}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                      {professional.phone}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm">
                      <span
                        className={`px-2 py-1 rounded text-xs font-medium ${
                          professional.is_active
                            ? 'bg-green-100 text-green-800'
                            : 'bg-gray-100 text-gray-800'
                        }`}
                      >
                        {professional.is_active ? 'Ativo' : 'Inativo'}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                      <Link href={`/dashboard/professionals/${professional.id}`}>
                        <Button variant="secondary" size="sm">
                          Editar
                        </Button>
                      </Link>
                      <button
                        onClick={() => setDeleteConfirm(professional.id)}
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
              Tem certeza que deseja deletar este profissional? Esta ação não pode ser desfeita.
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
