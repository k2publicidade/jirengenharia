'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type {
  CreateMaintenancePlanInput,
  UpdateMaintenancePlanInput,
} from '@/lib/validations/maintenance-plans';
import { calculateNextExecutionDate } from '@/lib/validations/maintenance-plans';

type MaintenancePlan = {
  id: string;
  organization_id: string;
  client_id: string;
  location_id: string;
  service_id: string;
  asset_id: string | null;
  name: string;
  frequency: 'weekly' | 'biweekly' | 'monthly' | 'quarterly' | 'semiannual' | 'annual';
  next_execution_date: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
};

/**
 * Get all maintenance plans for an organization
 */
export async function getMaintenancePlans(
  organizationId: string,
  clientId?: string
) {
  const supabase = createClient();

  let query = (supabase as any)
    .from('maintenance_plans')
    .select('*')
    .eq('organization_id', organizationId)
    .order('next_execution_date', { ascending: true });

  if (clientId) {
    query = query.eq('client_id', clientId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching maintenance plans:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan[];
}

/**
 * Get single maintenance plan by ID
 */
export async function getMaintenancePlanById(
  planId: string,
  organizationId: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('maintenance_plans')
    .select('*')
    .eq('id', planId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching maintenance plan:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan;
}

/**
 * Create a new maintenance plan
 */
export async function createMaintenancePlan(
  organizationId: string,
  input: CreateMaintenancePlanInput
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('maintenance_plans')
    .insert({
      organization_id: organizationId,
      client_id: input.client_id,
      location_id: input.location_id,
      service_id: input.service_id,
      asset_id: input.asset_id || null,
      name: input.name,
      frequency: input.frequency,
      next_execution_date: input.next_execution_date,
      is_active: input.is_active !== false,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating maintenance plan:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan;
}

/**
 * Update a maintenance plan
 */
export async function updateMaintenancePlan(
  planId: string,
  organizationId: string,
  input: UpdateMaintenancePlanInput
) {
  const supabase = createClient();

  const updateData: any = {
    updated_at: new Date().toISOString(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.frequency !== undefined) updateData.frequency = input.frequency;
  if (input.next_execution_date !== undefined) updateData.next_execution_date = input.next_execution_date;
  if (input.is_active !== undefined) updateData.is_active = input.is_active;
  if (input.client_id !== undefined) updateData.client_id = input.client_id;
  if (input.location_id !== undefined) updateData.location_id = input.location_id;
  if (input.service_id !== undefined) updateData.service_id = input.service_id;
  if (input.asset_id !== undefined) updateData.asset_id = input.asset_id;

  const { data, error } = await (supabase as any)
    .from('maintenance_plans')
    .update(updateData)
    .eq('id', planId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating maintenance plan:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan;
}

/**
 * Delete a maintenance plan
 */
export async function deleteMaintenancePlan(
  planId: string,
  organizationId: string
) {
  const supabase = createClient();

  const { error } = await (supabase as any)
    .from('maintenance_plans')
    .delete()
    .eq('id', planId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting maintenance plan:', error);
    throw new Error(error.message);
  }
}

/**
 * Search maintenance plans by name
 */
export async function searchMaintenancePlans(
  organizationId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('maintenance_plans')
    .select('*')
    .eq('organization_id', organizationId)
    .ilike('name', `%${query}%`)
    .order('next_execution_date', { ascending: true });

  if (error) {
    console.error('Error searching maintenance plans:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan[];
}

/**
 * Get plans due for execution (next_execution_date <= today)
 * Used by the cron job to generate work orders
 */
export async function getPlansDueForExecution(organizationId: string) {
  const supabase = createClient();

  const today = new Date().toISOString().split('T')[0];

  const { data, error } = await (supabase as any)
    .from('maintenance_plans')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('is_active', true)
    .lte('next_execution_date', today)
    .order('next_execution_date', { ascending: true });

  if (error) {
    console.error('Error fetching due plans:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan[];
}

/**
 * Update next execution date and mark as executed
 * Called after a work order is generated for this plan
 */
export async function updateNextExecutionDate(
  planId: string,
  organizationId: string,
  frequency: string
) {
  const supabase = createClient();

  // Calculate next execution date from today
  const today = new Date();
  const nextDate = calculateNextExecutionDate(today, frequency);

  const { data, error } = await (supabase as any)
    .from('maintenance_plans')
    .update({
      next_execution_date: nextDate,
      updated_at: new Date().toISOString(),
    })
    .eq('id', planId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating next execution date:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan;
}

/**
 * Get all plans for a specific location
 * Used for cascading dropdowns
 */
export async function getMaintenancePlansByLocation(
  organizationId: string,
  locationId: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('maintenance_plans')
    .select('*')
    .eq('organization_id', organizationId)
    .eq('location_id', locationId)
    .eq('is_active', true)
    .order('name', { ascending: true });

  if (error) {
    console.error('Error fetching plans by location:', error);
    throw new Error(error.message);
  }

  return data as MaintenancePlan[];
}
