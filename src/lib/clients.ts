'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type { CreateClientInput, UpdateClientInput, Address } from '@/lib/validations/clients';

type Client = Database['public']['Tables']['clients']['Row'];

export async function getClients(organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('clients')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching clients:', error);
    throw new Error(error.message);
  }

  return data as Client[];
}

export async function getClientById(clientId: string, organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('clients')
    .select('*')
    .eq('id', clientId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching client:', error);
    throw new Error(error.message);
  }

  return data as Client;
}

export async function createClientRecord(
  organizationId: string,
  input: CreateClientInput
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('clients')
    .insert({
      organization_id: organizationId,
      name: input.name,
      document: input.document,
      email: input.email,
      phone: input.phone,
      address: input.address || null,
      contact_person: input.contact_person || null,
      notes: input.notes || null,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating client:', error);
    throw new Error(error.message);
  }

  return data as Client;
}

export async function updateClient(
  clientId: string,
  organizationId: string,
  input: Partial<CreateClientInput>
) {
  const supabase = createClient();

  const updateData: Partial<Client> = {
    updated_at: new Date().toISOString(),
  };

  if (input.name) updateData.name = input.name;
  if (input.document) updateData.document = input.document;
  if (input.email) updateData.email = input.email;
  if (input.phone) updateData.phone = input.phone;
  if (input.address !== undefined) updateData.address = input.address;
  if (input.contact_person !== undefined) updateData.contact_person = input.contact_person;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.is_active !== undefined) updateData.is_active = input.is_active;

  const { data, error } = await (supabase as any)
    .from('clients')
    .update(updateData)
    .eq('id', clientId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating client:', error);
    throw new Error(error.message);
  }

  return data as Client;
}

export async function deleteClient(clientId: string, organizationId: string) {
  const supabase = createClient();

  const { error } = await (supabase as any)
    .from('clients')
    .delete()
    .eq('id', clientId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting client:', error);
    throw new Error(error.message);
  }
}

export async function searchClients(
  organizationId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('clients')
    .select('*')
    .eq('organization_id', organizationId)
    .or(`name.ilike.%${query}%,document.ilike.%${query}%,email.ilike.%${query}%,contact_person.ilike.%${query}%`)
    .order('name', { ascending: true });

  if (error) {
    console.error('Error searching clients:', error);
    throw new Error(error.message);
  }

  return data as Client[];
}
