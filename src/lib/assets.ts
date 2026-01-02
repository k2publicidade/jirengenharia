'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type { CreateAssetInput, UpdateAssetInput } from '@/lib/validations/assets';

type Asset = Database['public']['Tables']['assets']['Row'];

export async function getAssets(organizationId: string, clientId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('assets')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('client_id', clientId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching assets:', error);
    throw new Error(error.message);
  }

  return data as Asset[];
}

export async function getAssetById(
  assetId: string,
  clientId: string,
  organizationId: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('assets')
    .select('*')
    .eq('id', assetId)
    .eq('client_id', clientId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching asset:', error);
    throw new Error(error.message);
  }

  return data as Asset;
}

export async function createAsset(
  organizationId: string,
  clientId: string,
  input: CreateAssetInput
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('assets')
    .insert({
      organization_id: organizationId,
      client_id: clientId,
      asset_type: input.asset_type,
      brand: input.brand || null,
      model: input.model || null,
      serial_number: input.serial_number || null,
      installation_date: input.installation_date || null,
      warranty_expiration: input.warranty_expiration || null,
      notes: input.notes || null,
      location_id: input.location_id || null,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating asset:', error);
    throw new Error(error.message);
  }

  return data as Asset;
}

export async function updateAsset(
  assetId: string,
  clientId: string,
  organizationId: string,
  input: Partial<CreateAssetInput>
) {
  const supabase = createClient();

  const updateData: Partial<Asset> = {
    updated_at: new Date().toISOString(),
  };

  if (input.asset_type) updateData.asset_type = input.asset_type;
  if (input.brand !== undefined) updateData.brand = input.brand;
  if (input.model !== undefined) updateData.model = input.model;
  if (input.serial_number !== undefined) updateData.serial_number = input.serial_number;
  if (input.installation_date !== undefined) updateData.installation_date = input.installation_date;
  if (input.warranty_expiration !== undefined) updateData.warranty_expiration = input.warranty_expiration;
  if (input.notes !== undefined) updateData.notes = input.notes;
  if (input.location_id !== undefined) updateData.location_id = input.location_id as any;
  if (input.is_active !== undefined) updateData.is_active = input.is_active;

  const { data, error } = await (supabase as any)
    .from('assets')
    .update(updateData)
    .eq('id', assetId)
    .eq('client_id', clientId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating asset:', error);
    throw new Error(error.message);
  }

  return data as Asset;
}

export async function deleteAsset(
  assetId: string,
  clientId: string,
  organizationId: string
) {
  const supabase = createClient();

  const { error } = await (supabase as any)
    .from('assets')
    .delete()
    .eq('id', assetId)
    .eq('client_id', clientId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting asset:', error);
    throw new Error(error.message);
  }
}

export async function searchAssets(
  organizationId: string,
  clientId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('assets')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('client_id', clientId)
    .or(`asset_type.ilike.%${query}%,brand.ilike.%${query}%,model.ilike.%${query}%,serial_number.ilike.%${query}%`)
    .order('asset_type', { ascending: true });

  if (error) {
    console.error('Error searching assets:', error);
    throw new Error(error.message);
  }

  return data as Asset[];
}
