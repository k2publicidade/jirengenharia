'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type { CreateLocationInput, UpdateLocationInput } from '@/lib/validations/locations';

type Location = Database['public']['Tables']['client_locations']['Row'];

export async function getLocations(organizationId: string, clientId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('client_locations')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching locations:', error);
    throw new Error(error.message);
  }

  return data as Location[];
}

export async function getLocationById(
  locationId: string,
  clientId: string,
  organizationId: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('client_locations')
    .select('*')
    .eq('id', locationId)
    .eq('client_id', clientId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching location:', error);
    throw new Error(error.message);
  }

  return data as Location;
}

export async function createLocation(
  organizationId: string,
  clientId: string,
  input: CreateLocationInput
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('client_locations')
    .insert({
      organization_id: organizationId,
      client_id: clientId,
      name: input.name,
      address: input.address || null,
      contact_person: input.contact_person || null,
      contact_phone: input.contact_phone || null,
      notes: input.notes || null,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating location:', error);
    throw new Error(error.message);
  }

  return data as Location;
}

export async function updateLocation(
  locationId: string,
  clientId: string,
  organizationId: string,
  input: Partial<CreateLocationInput>
) {
  const supabase = createClient();

  const updateData: Partial<Location> = {
    updated_at: new Date().toISOString(),
  };

  if (input.name) updateData.name = input.name;
  if (input.address !== undefined) updateData.address = input.address;
  if (input.contact_person !== undefined) updateData.contact_person = input.contact_person;
  if (input.contact_phone !== undefined) updateData.contact_phone = input.contact_phone;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.is_active !== undefined) updateData.is_active = input.is_active;

  const { data, error } = await (supabase as any)
    .from('client_locations')
    .update(updateData)
    .eq('id', locationId)
    .eq('client_id', clientId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating location:', error);
    throw new Error(error.message);
  }

  return data as Location;
}

export async function deleteLocation(
  locationId: string,
  clientId: string,
  organizationId: string
) {
  const supabase = createClient();

  const { error } = await (supabase as any)
    .from('client_locations')
    .delete()
    .eq('id', locationId)
    .eq('client_id', clientId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting location:', error);
    throw new Error(error.message);
  }
}

export async function searchLocations(
  organizationId: string,
  clientId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('client_locations')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('client_id', clientId)
    .or(`name.ilike.%${query}%,contact_person.ilike.%${query}%,contact_phone.ilike.%${query}%`)
    .order('name', { ascending: true });

  if (error) {
    console.error('Error searching locations:', error);
    throw new Error(error.message);
  }

  return data as Location[];
}
