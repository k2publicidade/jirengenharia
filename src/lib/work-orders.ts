'use client';

import { createClient } from '@/lib/supabase/client';
import type { Database } from '@/types/database.types';
import type {
  CreateWorkOrderInput,
  UpdateWorkOrderStatusInput,
  ConsumeMaterialInput,
} from '@/lib/validations/work-orders';

type WorkOrder = Database['public']['Tables']['work_orders']['Row'];
type WorkOrderAssignment = Database['public']['Tables']['work_order_assignments']['Row'];
type WorkOrderChecklist = Database['public']['Tables']['work_order_checklists']['Row'];
type WorkOrderMaterial = Database['public']['Tables']['work_order_materials']['Row'];

/**
 * Generate next WO number for organization
 * Format: OS-YYYY-NNN (e.g., OS-2026-001)
 */
export async function generateWorkOrderNumber(organizationId: string): Promise<string> {
  const supabase = createClient();
  const year = new Date().getFullYear();

  // Get current sequence for this org and year
  const { data: seqData, error: seqError } = await (supabase as any)
    .from('work_order_sequences')
    .select('current_sequence')
    .eq('organization_id', organizationId)
    .eq('current_year', year)
    .single();

  let nextSequence = 1;

  if (seqError && seqError.code !== 'PGRST116') {
    // PGRST116 = no rows found (normal on first call)
    throw seqError;
  }

  if (seqData) {
    nextSequence = seqData.current_sequence + 1;
  }

  // Upsert sequence
  const { error: upsertError } = await (supabase as any)
    .from('work_order_sequences')
    .upsert({
      organization_id: organizationId,
      current_year: year,
      current_sequence: nextSequence,
    }, {
      onConflict: 'organization_id,current_year',
    });

  if (upsertError) {
    throw upsertError;
  }

  // Format: OS-YYYY-NNN
  return `OS-${year}-${String(nextSequence).padStart(3, '0')}`;
}

/**
 * Get all work orders for an organization/client
 */
export async function getWorkOrders(
  organizationId: string,
  clientId?: string
) {
  const supabase = createClient();

  let query = (supabase as any)
    .from('work_orders')
    .select('*')
    .eq('organization_id', organizationId)
    .order('created_at', { ascending: false });

  if (clientId) {
    query = query.eq('client_id', clientId);
  }

  const { data, error } = await query;

  if (error) {
    console.error('Error fetching work orders:', error);
    throw new Error(error.message);
  }

  return data as WorkOrder[];
}

/**
 * Get single work order by ID with all related data
 */
export async function getWorkOrderById(
  workOrderId: string,
  organizationId: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('work_orders')
    .select('*')
    .eq('id', workOrderId)
    .eq('organization_id', organizationId)
    .single();

  if (error) {
    console.error('Error fetching work order:', error);
    throw new Error(error.message);
  }

  // Fetch related assignments
  const { data: assignments, error: assignError } = await (supabase as any)
    .from('work_order_assignments')
    .select('*')
    .eq('work_order_id', workOrderId);

  // Fetch checklist items
  const { data: checklist, error: checklistError } = await (supabase as any)
    .from('work_order_checklists')
    .select('*')
    .eq('work_order_id', workOrderId)
    .order('order_index', { ascending: true });

  // Fetch material logs
  const { data: materials, error: materialError } = await (supabase as any)
    .from('work_order_materials')
    .select('*')
    .eq('work_order_id', workOrderId);

  return {
    workOrder: data as WorkOrder,
    assignments: (assignments || []) as WorkOrderAssignment[],
    checklists: (checklist || []) as WorkOrderChecklist[],
    materials: (materials || []) as WorkOrderMaterial[],
  };
}

/**
 * Create a new work order
 */
export async function createWorkOrder(
  organizationId: string,
  input: CreateWorkOrderInput,
  userId: string
) {
  const supabase = createClient();

  // Generate WO number
  const woNumber = await generateWorkOrderNumber(organizationId);

  // Create work order
  const { data, error } = await (supabase as any)
    .from('work_orders')
    .insert({
      organization_id: organizationId,
      client_id: input.client_id,
      location_id: input.location_id,
      service_id: input.service_id,
      asset_id: input.asset_id || null,
      wo_number: woNumber,
      status: input.status || 'created',
      priority: input.priority || 'medium',
      scheduled_date: input.scheduled_date || null,
      description: input.description,
      internal_notes: input.internal_notes || null,
      created_by: userId,
      updated_by: userId,
    })
    .select()
    .single();

  if (error) {
    console.error('Error creating work order:', error);
    throw new Error(error.message);
  }

  const workOrderId = (data as any).id;

  // Add professional assignments
  if (input.professional_ids && input.professional_ids.length > 0) {
    const assignments = input.professional_ids.map((profId) => ({
      work_order_id: workOrderId,
      professional_id: profId,
      assigned_by: userId,
      assigned_at: new Date().toISOString(),
    }));

    const { error: assignError } = await (supabase as any)
      .from('work_order_assignments')
      .insert(assignments);

    if (assignError) {
      console.error('Error assigning professionals:', assignError);
      throw new Error(assignError.message);
    }
  }

  // Add checklist items
  if (input.checklist_items && input.checklist_items.length > 0) {
    const checklist = input.checklist_items.map((item, idx) => ({
      work_order_id: workOrderId,
      item: item.item,
      is_checked: false,
      order_index: item.order_index || idx,
    }));

    const { error: checklistError } = await (supabase as any)
      .from('work_order_checklists')
      .insert(checklist);

    if (checklistError) {
      console.error('Error creating checklist:', checklistError);
      throw new Error(checklistError.message);
    }
  }

  return data as WorkOrder;
}

/**
 * Update work order status
 */
export async function updateWorkOrderStatus(
  workOrderId: string,
  organizationId: string,
  input: UpdateWorkOrderStatusInput,
  userId: string
) {
  const supabase = createClient();

  const updateData: any = {
    status: input.status,
    updated_by: userId,
    updated_at: new Date().toISOString(),
  };

  if (input.status === 'in_progress') {
    updateData.started_at = new Date().toISOString();
  } else if (input.status === 'completed') {
    updateData.completed_at = new Date().toISOString();
  }

  if (input.internal_notes) {
    updateData.internal_notes = input.internal_notes;
  }

  const { data, error } = await (supabase as any)
    .from('work_orders')
    .update(updateData)
    .eq('id', workOrderId)
    .eq('organization_id', organizationId)
    .select()
    .single();

  if (error) {
    console.error('Error updating work order status:', error);
    throw new Error(error.message);
  }

  return data as WorkOrder;
}

/**
 * Delete a work order (only if in 'created' or 'cancelled' status)
 */
export async function deleteWorkOrder(
  workOrderId: string,
  organizationId: string
) {
  const supabase = createClient();

  // Check current status
  const { data: woData, error: fetchError } = await (supabase as any)
    .from('work_orders')
    .select('status')
    .eq('id', workOrderId)
    .eq('organization_id', organizationId)
    .single();

  if (fetchError) {
    throw fetchError;
  }

  const status = (woData as any).status;
  if (!['created', 'cancelled'].includes(status)) {
    throw new Error('Não é possível deletar uma OS já iniciada ou concluída');
  }

  // Delete assignments first (cascade)
  await (supabase as any)
    .from('work_order_assignments')
    .delete()
    .eq('work_order_id', workOrderId);

  // Delete checklists
  await (supabase as any)
    .from('work_order_checklists')
    .delete()
    .eq('work_order_id', workOrderId);

  // Delete materials
  await (supabase as any)
    .from('work_order_materials')
    .delete()
    .eq('work_order_id', workOrderId);

  // Delete work order
  const { error } = await (supabase as any)
    .from('work_orders')
    .delete()
    .eq('id', workOrderId)
    .eq('organization_id', organizationId);

  if (error) {
    console.error('Error deleting work order:', error);
    throw new Error(error.message);
  }
}

/**
 * Search work orders by WO number, client, or service
 */
export async function searchWorkOrders(
  organizationId: string,
  query: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('work_orders')
    .select('*')
    .eq('organization_id', organizationId)
    .or(
      `wo_number.ilike.%${query}%,description.ilike.%${query}%`,
      { foreignTable: 'clients' }
    )
    .order('created_at', { ascending: false });

  if (error) {
    console.error('Error searching work orders:', error);
    throw new Error(error.message);
  }

  return data as WorkOrder[];
}

/**
 * Update checklist item
 */
export async function updateChecklistItem(
  checklistId: string,
  workOrderId: string,
  organizationId: string,
  isChecked: boolean,
  userId?: string
) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('work_order_checklists')
    .update({
      is_checked: isChecked,
      checked_by: isChecked ? userId : null,
      checked_at: isChecked ? new Date().toISOString() : null,
    })
    .eq('id', checklistId)
    .eq('work_order_id', workOrderId)
    .select()
    .single();

  if (error) {
    console.error('Error updating checklist:', error);
    throw new Error(error.message);
  }

  return data as WorkOrderChecklist;
}

/**
 * Log material consumption for a work order
 */
export async function logMaterialConsumption(
  workOrderId: string,
  organizationId: string,
  materials: ConsumeMaterialInput[],
  userId: string
) {
  const supabase = createClient();

  // Log material consumption
  const logs = materials.map((m) => ({
    work_order_id: workOrderId,
    material_id: m.material_id,
    quantity_used: m.quantity_used,
    logged_by: userId,
    logged_at: new Date().toISOString(),
  }));

  const { data, error } = await (supabase as any)
    .from('work_order_materials')
    .insert(logs)
    .select();

  if (error) {
    console.error('Error logging materials:', error);
    throw new Error(error.message);
  }

  // Update material stock for each material
  for (const material of materials) {
    // Create stock movement entry
    await (supabase as any)
      .from('stock_movements')
      .insert({
        organization_id: organizationId,
        material_id: material.material_id,
        movement_type: 'consumption',
        quantity: -material.quantity_used,
        reference_type: 'work_order',
        reference_id: workOrderId,
        created_by: userId,
      });

    // Update material current_stock
    const { data: materialData } = await (supabase as any)
      .from('materials')
      .select('current_stock')
      .eq('id', material.material_id)
      .eq('organization_id', organizationId)
      .single();

    if (materialData) {
      const newStock = Math.max(0, (materialData as any).current_stock - material.quantity_used);
      await (supabase as any)
        .from('materials')
        .update({ current_stock: newStock })
        .eq('id', material.material_id)
        .eq('organization_id', organizationId);
    }
  }

  return data;
}

/**
 * Get professionals assigned to a work order
 */
export async function getWorkOrderProfessionals(workOrderId: string) {
  const supabase = createClient();

  const { data, error } = await (supabase as any)
    .from('work_order_assignments')
    .select('professional_id')
    .eq('work_order_id', workOrderId);

  if (error) {
    console.error('Error fetching professionals:', error);
    throw new Error(error.message);
  }

  return (data || []).map((d: any) => d.professional_id);
}

/**
 * Reassign professionals to a work order
 */
export async function reassignProfessionals(
  workOrderId: string,
  organizationId: string,
  professionalIds: string[],
  userId: string
) {
  const supabase = createClient();

  // Delete existing assignments
  await (supabase as any)
    .from('work_order_assignments')
    .delete()
    .eq('work_order_id', workOrderId);

  // Insert new assignments
  if (professionalIds.length > 0) {
    const assignments = professionalIds.map((profId) => ({
      work_order_id: workOrderId,
      professional_id: profId,
      assigned_by: userId,
      assigned_at: new Date().toISOString(),
    }));

    const { error } = await (supabase as any)
      .from('work_order_assignments')
      .insert(assignments);

    if (error) {
      console.error('Error reassigning professionals:', error);
      throw new Error(error.message);
    }
  }
}
