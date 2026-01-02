# SaaS - Sistema de Gestão em Ar Condicionado

Sistema completo de gestão operacional para empresas de ar condicionado central e renovação de ar.

## Stack Técnico

- **Frontend**: Next.js 13 + TypeScript + React 18 + Tailwind CSS
- **Backend**: Supabase (Postgres + Auth + Storage)
- **Deploy**: Vercel
- **Pacotes**: npm

## Pré-requisitos

- Node.js 18.16+ (recomendado 18.17+)
- npm 9.5+
- Conta no [Supabase](https://supabase.com)
- Conta no [Vercel](https://vercel.com) (opcional, para deploy)

## Setup Local

### 1. Clonar o repositório

```bash
git clone <repo-url>
cd saas-ar-condicionado
```

### 2. Instalar dependências

```bash
npm install
```

### 3. Configurar variáveis de ambiente

Copie o arquivo `.env.example` para `.env.local`:

```bash
cp .env.example .env.local
```

Preencha as seguintes variáveis com seus dados do Supabase:

```env
NEXT_PUBLIC_SUPABASE_URL=https://seu-projeto.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=sua-chave-anon
SUPABASE_SERVICE_ROLE_KEY=sua-chave-service-role
NEXT_PUBLIC_APP_URL=http://localhost:3000
CRON_SECRET=seu-secret-aleatorio
```

### 4. Configurar Supabase

#### 4.1 Criar projeto no Supabase

1. Acesse [Supabase](https://app.supabase.com)
2. Clique em "New Project"
3. Preencha os dados e crie o projeto
4. Copie as chaves do projeto em `Project Settings > API Keys`

#### 4.2 Aplicar migrations

```bash
# Com Supabase CLI
npm install -g supabase
supabase db push
```

Ou manualmente:
1. Acesse o painel do Supabase
2. Vá para "SQL Editor"
3. Cole o conteúdo de `supabase/migrations/001_initial_schema.sql`
4. Execute o SQL

### 5. Executar aplicação em desenvolvimento

```bash
npm run dev
```

Acesse http://localhost:3000

## Estrutura do Projeto

```
src/
├── app/              # Rotas e páginas do Next.js
│   ├── (auth)/      # Rotas de autenticação (login, register)
│   ├── (dashboard)/ # Área protegida (painel principal)
│   └── api/         # API routes e cron jobs
├── components/       # Componentes React reutilizáveis
├── lib/
│   ├── supabase/    # Clientes Supabase (client, server)
│   ├── constants.ts # Enums e constantes
│   └── utils.ts     # Funções utilitárias
├── types/           # Tipos TypeScript
└── styles/          # Estilos CSS
```

## Ambiente de Produção (Vercel)

### Deploy automático

1. Conecte o repositório GitHub ao Vercel:
   - Acesse [Vercel](https://vercel.com)
   - Clique em "New Project"
   - Selecione o repositório
   - Configure as variáveis de ambiente
   - Clique em "Deploy"

### Variáveis de ambiente

Você deve configurar no Vercel:

```env
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
NEXT_PUBLIC_APP_URL=https://seu-dominio.com
CRON_SECRET=mesmo-secret-do-dev
```

## Banco de Dados

### Tabelas Principais

- **organizations**: Dados da organização (multi-tenant)
- **users**: Usuários internos com papéis/permissões
- **services**: Catálogo de serviços
- **professionals**: Profissionais contratados
- **materials**: Catálogo de materiais/insumos
- **clients**: Clientes (empresas/condomínios)
- **client_locations**: Unidades/locais de atendimento
- **assets**: Equipamentos dos clientes
- **work_orders**: Ordens de serviço
- **work_order_assignments**: Alocação de profissionais
- **work_order_materials**: Materiais consumidos
- **work_order_photos**: Fotos das OS
- **work_order_checklists**: Checklist de execução
- **audit_logs**: Logs de auditoria

Para detalhes completos, veja `supabase/migrations/001_initial_schema.sql`

## Autenticação

A aplicação usa Supabase Auth com email/password.

### Fluxo de autenticação

1. Usuário faz login
2. Supabase valida as credenciais
3. App armazena a sessão (cookies)
4. Middleware protege rotas autenticadas

### Papéis (Roles)

- **owner**: Acesso total ao sistema
- **admin**: Gestão de usuários, relatórios, auditoria
- **supervisor**: Gestão de OS, alocação de profissionais
- **technician**: Acesso às suas próprias OS
- **client**: Visualização das suas OS

## Segurança

### RLS (Row-Level Security)

Todas as tabelas usam RLS para garantir isolamento por organização:

```sql
-- Exemplo: usuários só veem dados da sua organização
CREATE POLICY "Users can view own org data"
  ON public.work_orders
  FOR SELECT
  USING (organization_id = auth.uid()::uuid);
```

### Service Role Key

**NUNCA** exponha a `SUPABASE_SERVICE_ROLE_KEY` no client. Use apenas em:
- API routes servidor
- Cron jobs
- Operações administrativas

### Variáveis de ambiente

Mantenha `.env.local` seguro e **nunca** commite com dados reais:

```bash
# .gitignore já bloqueia esses arquivos
.env.local
.env.*.local
```

## Testes

```bash
# Testes de tipos
npm run type-check

# Build de produção
npm run build

# Lint
npm run lint
```

## Cron Jobs

A aplicação usa Vercel Cron para gerar OS recorrentes de manutenção preventiva.

### Configuração

No arquivo `vercel.json`:

```json
{
  "crons": [{
    "path": "/api/cron/generate-preventive",
    "schedule": "0 0 * * 1"
  }]
}
```

**Schedule**: Segunda-feira 00:00 UTC

## Troubleshooting

### Erro: "SUPABASE_URL not found"

Certifique-se que `.env.local` está preenchido corretamente.

### Erro: "Unauthorized" ao fazer login

- Verifique se o Supabase Auth está habilitado
- Valide as chaves de API
- Verifique as políticas RLS

### Build falha

```bash
npm run type-check    # Verifica erros TypeScript
rm -rf .next          # Limpa cache
npm run build         # Tenta novamente
```

## Contribuindo

1. Crie uma branch para sua feature: `git checkout -b feat/sua-feature`
2. Faça pequenos commits
3. Abra um PR para revisão

## Roadmap

### MVP ✅

- [x] Setup inicial (Next.js + Supabase)
- [ ] Autenticação (login/register)
- [ ] CRUD Serviços, Profissionais, Materiais
- [ ] CRUD Clientes e Locais
- [ ] Gestão de Ativos
- [ ] Ordens de Serviço
- [ ] Controle de Estoque
- [ ] Manutenção Preventiva
- [ ] Compras e Fornecedores
- [ ] Relatórios Operacionais
- [ ] Auditoria e Notificações

### v1

- Dashboard avançado com gráficos
- Agendamento visual (calendário)
- Assinatura digital de OS
- Notificações por email
- Mobile responsivo
- Permissões granulares

## Suporte

Para dúvidas ou problemas, abra uma [issue](https://github.com/seu-repo/issues).

## Licença

Proprietário - Todos os direitos reservados
