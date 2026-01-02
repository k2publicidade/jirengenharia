import { z } from 'zod';

export const createMaterialSchema = z.object({
  name: z.string()
    .min(2, 'Nome deve ter no mínimo 2 caracteres')
    .max(100, 'Nome deve ter no máximo 100 caracteres'),
  description: z.string()
    .max(500, 'Descrição deve ter no máximo 500 caracteres')
    .optional()
    .nullable(),
  unit: z.string()
    .min(1, 'Unidade é obrigatória')
    .max(50, 'Unidade deve ter no máximo 50 caracteres'),
  category: z.string()
    .min(1, 'Categoria é obrigatória')
    .max(100, 'Categoria deve ter no máximo 100 caracteres'),
  current_stock: z.coerce.number()
    .nonnegative('Estoque atual não pode ser negativo'),
  minimum_stock: z.coerce.number()
    .nonnegative('Estoque mínimo não pode ser negativo'),
  unit_cost: z.coerce.number()
    .positive('Custo unitário deve ser maior que 0')
    .optional()
    .nullable(),
  is_active: z.boolean().default(true),
});

export type CreateMaterialInput = z.infer<typeof createMaterialSchema>;

export const updateMaterialSchema = createMaterialSchema.partial().extend({
  id: z.string().uuid('ID inválido'),
});

export type UpdateMaterialInput = z.infer<typeof updateMaterialSchema>;

// Material units
export const MATERIAL_UNITS = [
  { value: 'unidade', label: 'Unidade' },
  { value: 'metro', label: 'Metro (m)' },
  { value: 'quilograma', label: 'Quilograma (kg)' },
  { value: 'litro', label: 'Litro (L)' },
  { value: 'metro cúbico', label: 'Metro Cúbico (m³)' },
  { value: 'polegada', label: 'Polegada (")' },
  { value: 'milímetro', label: 'Milímetro (mm)' },
  { value: 'tubo', label: 'Tubo' },
  { value: 'rolo', label: 'Rolo' },
  { value: 'pacote', label: 'Pacote' },
] as const;

// Material categories
export const MATERIAL_CATEGORIES = [
  { value: 'refrigerante', label: 'Refrigerante' },
  { value: 'óleo', label: 'Óleo' },
  { value: 'tubo e mangueira', label: 'Tubo e Mangueira' },
  { value: 'conexão', label: 'Conexão' },
  { value: 'filtro', label: 'Filtro' },
  { value: 'isolante', label: 'Isolante' },
  { value: 'vedante', label: 'Vedante' },
  { value: 'elétrico', label: 'Elétrico' },
  { value: 'ferragem', label: 'Ferragem' },
  { value: 'limpeza', label: 'Limpeza' },
  { value: 'outro', label: 'Outro' },
] as const;
