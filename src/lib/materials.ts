'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type { CreateMaterialInput, UpdateMaterialInput } from '@/lib/validations/materials';

type Material = Database['public']['Tables']['materials']['Row'];

export async function getMaterials(organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('materials')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error fetching materials:', error);
    throw new Error(error.message);
  }

  return data as Material[];
}

export async function getMaterialById(materialId: string, organizationId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('materials')
    .select('*')
    .eq('id', materialId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching material:', error);
    throw new Error(error.message);
  }

  return data as Material;
}

export async function createMaterial(
  organizationId: string,
  input: CreateMaterialInput
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('materials')
    .insert({
      organization_id: organizationId,
      name: input.name,
      description: input.description || null,
      unit: input.unit,
      category: input.category,
      current_stock: input.current_stock,
      minimum_stock: input.minimum_stock,
      unit_cost: input.unit_cost || null,
      is_active: input.is_active,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating material:', error);
    throw new Error(error.message);
  }

  return data as Material;
}

export async function updateMaterial(
  materialId: string,
  organizationId: string,
  input: Partial<CreateMaterialInput>
) {
  const supabase = createClient();

  const updateData: Partial<Material> = {
    updated_at: new Date().toISOString(),
  };

  if (input.name) updateData.name = input.name;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.unit) updateData.unit = input.unit;
  if (input.category) updateData.category = input.category;
  if (input.current_stock !== undefined) updateData.current_stock = input.current_stock;
  if (input.minimum_stock !== undefined) updateData.minimum_stock = input.minimum_stock;
  if (input.unit_cost !== undefined) updateData.unit_cost = input.unit_cost;
  if (input.is_active !== undefined) updateData.is_active = input.is_active;

  const { data, error } = await (supabase as any)
    .from('materials')
    .update(updateData)
    .eq('id', materialId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating material:', error);
    throw new Error(error.message);
  }

  return data as Material;
}

export async function deleteMaterial(materialId: string, organizationId: string) {
  const supabase = createClient();

  const { error } = await (supabase as any)
    .from('materials')
    .delete()
    .eq('id', materialId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting material:', error);
    throw new Error(error.message);
  }
}

export async function searchMaterials(
  organizationId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('materials')
    .select('*')
    .eq('organization_id', organizationId)
    .or(`name.ilike.%${query}%,description.ilike.%${query}%,category.ilike.%${query}%`)
    .order('name', { ascending: true });

  if (error) {
    console.error('Error searching materials:', error);
    throw new Error(error.message);
  }

  return data as Material[];
}
