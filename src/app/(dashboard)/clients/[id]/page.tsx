'use client';

import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/hooks/useAuth';
import { updateClient, getClientById } from '@/lib/clients';
import { ClientForm } from '@/components/forms/ClientForm';
import { createClient } from '@/lib/supabase/client';
import type { CreateClientInput } from '@/lib/validations/clients';
import type { Database } from '@/types/database.types';
import { useState, useEffect } from 'react';

type ClientType = Database['public']['Tables']['clients']['Row'];

export default function EditClientPage() {
  const router = useRouter();
  const params = useParams();
  const clientId = params.id as string;
  const { user, loading: authLoading } = useAuth();
  const [client, setClient] = useState<ClientType | null>(null);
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
    const fetchClient = async () => {
      if (!orgId) return;

      setIsLoading(true);
      setError(null);

      try {
        const data = await getClientById(clientId, orgId);
        setClient(data);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar cliente';
        setError(message);
      } finally {
        setIsLoading(false);
      }
    };

    if (orgId) {
      fetchClient();
    }
  }, [clientId, orgId]);

  const handleSubmit = async (data: CreateClientInput) => {
    if (!orgId) return;

    setIsSubmitting(true);

    try {
      await updateClient(clientId, orgId, data);
      router.push('/dashboard/clients');
    } catch (error) {
      console.error('Error updating client:', error);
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
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/dashboard/clients" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Clientes
        </Link>
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <p className="text-red-800">{error}</p>
        </div>
      </div>
    );
  }

  if (!client) {
    return (
      <div className="max-w-3xl mx-auto space-y-6">
        <Link href="/dashboard/clients" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Clientes
        </Link>
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">Cliente não encontrado</p>
        </div>
      </div>
    );
  }

  const addressParts = [];
  if (client.address) {
    const addr = client.address as any;
    if (addr.street) addressParts.push(addr.street);
    if (addr.number) addressParts.push(addr.number);
    if (addr.neighborhood) addressParts.push(addr.neighborhood);
    if (addr.city) addressParts.push(addr.city);
    if (addr.state) addressParts.push(addr.state);
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <Link href="/dashboard/clients" className="text-blue-600 hover:text-blue-700 text-sm">
          ← Voltar para Clientes
        </Link>
        <h1 className="text-3xl font-bold text-gray-900 mt-4">
          Editar Cliente: {client.name}
        </h1>
        <p className="text-gray-600 mt-2">
          Atualize os detalhes do cliente
        </p>
      </div>

      {/* Form */}
      <div className="bg-white rounded-lg shadow p-6">
        <ClientForm
          initialData={client}
          onSubmit={handleSubmit}
          isLoading={isSubmitting}
          submitLabel="Salvar Alterações"
        />
      </div>

      {/* Client Information Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-blue-50 rounded-lg p-4">
          <p className="text-sm text-blue-600 font-medium">Email</p>
          <p className="text-lg font-semibold text-blue-900 mt-1">{client.email}</p>
          <a
            href={`mailto:${client.email}`}
            className="text-sm text-blue-600 hover:text-blue-700 mt-2 inline-block"
          >
            Enviar email
          </a>
        </div>

        <div className="bg-green-50 rounded-lg p-4">
          <p className="text-sm text-green-600 font-medium">Telefone</p>
          <p className="text-lg font-semibold text-green-900 mt-1">{client.phone}</p>
          <a
            href={`tel:${client.phone}`}
            className="text-sm text-green-600 hover:text-green-700 mt-2 inline-block"
          >
            Ligar agora
          </a>
        </div>
      </div>

      {/* Address Information */}
      {addressParts.length > 0 && (
        <div className="bg-purple-50 rounded-lg p-4">
          <p className="text-sm text-purple-600 font-medium">Endereço</p>
          <p className="text-base font-semibold text-purple-900 mt-1">
            {addressParts.join(', ')}
          </p>
        </div>
      )}

      {/* Notes */}
      {client.notes && (
        <div className="bg-yellow-50 rounded-lg p-4">
          <p className="text-sm text-yellow-600 font-medium">Notas</p>
          <p className="text-base text-yellow-900 mt-1 whitespace-pre-wrap">{client.notes}</p>
        </div>
      )}

      {/* Meta information */}
      <div className="bg-gray-50 rounded-lg p-4 text-xs text-gray-600 space-y-1">
        <p>
          <strong>ID:</strong> {client.id}
        </p>
        <p>
          <strong>CNPJ/CPF:</strong> {client.document}
        </p>
        <p>
          <strong>Contato:</strong> {client.contact_person || '-'}
        </p>
        <p>
          <strong>Criado em:</strong> {new Date(client.created_at).toLocaleString('pt-BR')}
        </p>
        <p>
          <strong>Última atualização:</strong> {new Date(client.updated_at).toLocaleString('pt-BR')}
        </p>
      </div>
    </div>
  );
}
