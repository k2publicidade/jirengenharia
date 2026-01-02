import { z } from 'zod';

export const addressSchema = z.object({
  street: z.string().max(200, 'Rua deve ter no máximo 200 caracteres').optional().nullable(),
  number: z.string().max(20, 'Número deve ter no máximo 20 caracteres').optional().nullable(),
  neighborhood: z.string().max(100, 'Bairro deve ter no máximo 100 caracteres').optional().nullable(),
  city: z.string().max(100, 'Cidade deve ter no máximo 100 caracteres').optional().nullable(),
  state: z.string().max(2, 'Estado deve ter 2 caracteres').optional().nullable(),
  postal_code: z.string().max(20, 'CEP deve ter no máximo 20 caracteres').optional().nullable(),
});

export type Address = z.infer<typeof addressSchema>;

export const createClientSchema = z.object({
  name: z.string()
    .min(2, 'Nome deve ter no mínimo 2 caracteres')
    .max(200, 'Nome deve ter no máximo 200 caracteres'),
  document: z.string()
    .min(11, 'CNPJ/CPF inválido')
    .max(20, 'CNPJ/CPF inválido'),
  email: z.string()
    .email('Email inválido'),
  phone: z.string()
    .min(10, 'Telefone deve ter no mínimo 10 caracteres')
    .max(20, 'Telefone deve ter no máximo 20 caracteres'),
  address: addressSchema.optional().nullable(),
  contact_person: z.string()
    .max(100, 'Nome do contato deve ter no máximo 100 caracteres')
    .optional()
    .nullable(),
  notes: z.string()
    .max(1000, 'Notas devem ter no máximo 1000 caracteres')
    .optional()
    .nullable(),
  is_active: z.boolean().default(true),
});

export type CreateClientInput = z.infer<typeof createClientSchema>;

export const updateClientSchema = createClientSchema.partial().extend({
  id: z.string().uuid('ID inválido'),
});

export type UpdateClientInput = z.infer<typeof updateClientSchema>;
