'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type { CreateServiceInput, UpdateServiceInput } from '@/lib/validations/services';

type Service = Database['public']['Tables']['services']['Row'];

export async function getServices(organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('services')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching services:', error);
    throw new Error(error.message);
  }

  return data as Service[];
}

export async function getServiceById(serviceId: string, organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('services')
    .select('*')
    .eq('id', serviceId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching service:', error);
    throw new Error(error.message);
  }

  return data as Service;
}

export async function createService(
  organizationId: string,
  input: CreateServiceInput
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('services')
    .insert({
      organization_id: organizationId,
      name: input.name,
      description: input.description || null,
      category: input.category,
      estimated_duration_hours: input.estimated_duration_hours || null,
      default_price: input.default_price || null,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating service:', error);
    throw new Error(error.message);
  }

  return data as Service;
}

export async function updateService(
  serviceId: string,
  organizationId: string,
  input: Partial<CreateServiceInput>
) {
  const supabase = createClient();

  const updateData: Partial<Service> = {
    updated_at: new Date().toISOString(),
  };

  if (input.name) updateData.name = input.name;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.category) updateData.category = input.category;
  if (input.estimated_duration_hours !== undefined)
    updateData.estimated_duration_hours = input.estimated_duration_hours;
  if (input.default_price !== undefined) updateData.default_price = input.default_price;
  if (input.is_active !== undefined) updateData.is_active = input.is_active;

  const { data, error } = await (supabase as any)
    .from('services')
    .update(updateData)
    .eq('id', serviceId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating service:', error);
    throw new Error(error.message);
  }

  return data as Service;
}

export async function deleteService(serviceId: string, organizationId: string) {
  const supabase = createClient();

  const { error } = await (supabase as any)
    .from('services')
    .delete()
    .eq('id', serviceId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting service:', error);
    throw new Error(error.message);
  }
}

export async function searchServices(
  organizationId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('services')
    .select('*')
    .eq('organization_id', organizationId)
    .or(`name.ilike.%${query}%,description.ilike.%${query}%`)
    .order('name', { ascending: true });

  if (error) {
    console.error('Error searching services:', error);
    throw new Error(error.message);
  }

  return data as Service[];
}
