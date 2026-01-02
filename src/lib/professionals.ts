'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type { CreateProfessionalInput, UpdateProfessionalInput } from '@/lib/validations/professionals';

type Professional = Database['public']['Tables']['professionals']['Row'];

export async function getProfessionals(organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('professionals')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching professionals:', error);
    throw new Error(error.message);
  }

  return data as Professional[];
}

export async function getProfessionalById(professionalId: string, organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('professionals')
    .select('*')
    .eq('id', professionalId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching professional:', error);
    throw new Error(error.message);
  }

  return data as Professional;
}

export async function createProfessional(
  organizationId: string,
  input: CreateProfessionalInput
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('professionals')
    .insert({
      organization_id: organizationId,
      full_name: input.full_name,
      phone: input.phone,
      email: input.email,
      specialty: input.specialty,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating professional:', error);
    throw new Error(error.message);
  }

  return data as Professional;
}

export async function updateProfessional(
  professionalId: string,
  organizationId: string,
  input: Partial<CreateProfessionalInput>
) {
  const supabase = createClient();

  const updateData: Partial<Professional> = {
    updated_at: new Date().toISOString(),
  };

  if (input.full_name) updateData.full_name = input.full_name;
  if (input.phone) updateData.phone = input.phone;
  if (input.email) updateData.email = input.email;
  if (input.specialty) updateData.specialty = input.specialty;
  if (input.is_active !== undefined) updateData.is_active = input.is_active;

  const { data, error } = await (supabase as any)
    .from('professionals')
    .update(updateData)
    .eq('id', professionalId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating professional:', error);
    throw new Error(error.message);
  }

  return data as Professional;
}

export async function deleteProfessional(professionalId: string, organizationId: string) {
  const supabase = createClient();

  const { error } = await (supabase as any)
    .from('professionals')
    .delete()
    .eq('id', professionalId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting professional:', error);
    throw new Error(error.message);
  }
}

export async function searchProfessionals(
  organizationId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('professionals')
    .select('*')
    .eq('organization_id', organizationId)
    .or(`full_name.ilike.%${query}%,email.ilike.%${query}%,specialty.ilike.%${query}%`)
    .order('full_name', { ascending: true });

  if (error) {
    console.error('Error searching professionals:', error);
    throw new Error(error.message);
  }

  return data as Professional[];
}
