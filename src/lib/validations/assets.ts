import { z } from 'zod';

export const createAssetSchema = z.object({
  asset_type: z.string()
    .min(2, 'Tipo de ativo é obrigatório')
    .max(100, 'Tipo deve ter no máximo 100 caracteres'),
  brand: z.string()
    .max(100, 'Marca deve ter no máximo 100 caracteres')
    .optional()
    .nullable(),
  model: z.string()
    .max(100, 'Modelo deve ter no máximo 100 caracteres')
    .optional()
    .nullable(),
  serial_number: z.string()
    .max(100, 'Número de série deve ter no máximo 100 caracteres')
    .optional()
    .nullable(),
  installation_date: z.string().date().optional().nullable(),
  warranty_expiration: z.string().date().optional().nullable(),
  notes: z.string()
    .max(1000, 'Notas devem ter no máximo 1000 caracteres')
    .optional()
    .nullable(),
  is_active: z.boolean().default(true),
  location_id: z.string().uuid('Local inválido').optional().nullable(),
});

export type CreateAssetInput = z.infer<typeof createAssetSchema>;

export const updateAssetSchema = createAssetSchema.partial().extend({
  id: z.string().uuid('ID inválido'),
});

export type UpdateAssetInput = z.infer<typeof updateAssetSchema>;

// Asset types for HVAC systems
export const ASSET_TYPES = [
  { value: 'unidade evaporadora', label: 'Unidade Evaporadora' },
  { value: 'unidade condensadora', label: 'Unidade Condensadora' },
  { value: 'fan coil', label: 'Fan Coil' },
  { value: 'filtro', label: 'Filtro' },
  { value: 'compressor', label: 'Compressor' },
  { value: 'termostato', label: 'Termostato' },
  { value: 'tubulação', label: 'Tubulação' },
  { value: 'válvula', label: 'Válvula' },
  { value: 'condensador', label: 'Condensador' },
  { value: 'evaporador', label: 'Evaporador' },
  { value: 'bomba de ar', label: 'Bomba de Ar' },
  { value: 'sensor', label: 'Sensor' },
  { value: 'motor', label: 'Motor' },
  { value: 'controlador', label: 'Controlador' },
  { value: 'outro', label: 'Outro' },
] as const;
