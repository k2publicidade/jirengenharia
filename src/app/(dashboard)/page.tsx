'use client';

import { useAuth } from '@/hooks/useAuth';

export default function DashboardPage() {
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      {/* Welcome section */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg p-6">
        <h1 className="text-3xl font-bold">Bem-vindo!</h1>
        <p className="text-blue-100 mt-2">
          {user?.email && `Olá, ${user.email}`}
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard
          title="Ordens de Serviço"
          value="0"
          subtitle="Esta semana"
          icon="📋"
        />
        <StatCard
          title="Profissionais"
          value="0"
          subtitle="Ativos"
          icon="👨‍💼"
        />
        <StatCard
          title="Clientes"
          value="0"
          subtitle="Total"
          icon="🏢"
        />
        <StatCard
          title="Materiais"
          value="0"
          subtitle="Em estoque"
          icon="📦"
        />
      </div>

      {/* Quick actions */}
      <div>
        <h2 className="text-xl font-bold text-gray-900 mb-4">Ações rápidas</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <QuickActionCard
            title="Criar Ordem de Serviço"
            description="Abra uma nova OS para um cliente"
            href="/dashboard/work-orders/new"
            icon="📝"
          />
          <QuickActionCard
            title="Registrar Material"
            description="Adicione um novo material ao estoque"
            href="/dashboard/materials/new"
            icon="➕"
          />
          <QuickActionCard
            title="Novo Cliente"
            description="Cadastre um novo cliente"
            href="/dashboard/clients/new"
            icon="🆕"
          />
          <QuickActionCard
            title="Relatórios"
            description="Visualize relatórios operacionais"
            href="/dashboard/reports"
            icon="📊"
          />
        </div>
      </div>

      {/* Info section */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">
          🚀 Bem-vindo ao MVP!
        </h3>
        <p className="text-blue-800 text-sm">
          Este é o painel inicial do seu sistema. Use o menu lateral para
          acessar os diferentes módulos. Comece cadastrando seus serviços,
          profissionais e clientes para começar a usar o sistema.
        </p>
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  subtitle,
  icon,
}: {
  title: string;
  value: string | number;
  subtitle: string;
  icon: string;
}) {
  return (
    <div className="bg-white rounded-lg shadow p-6 space-y-2">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-gray-600 text-sm font-medium">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-2">{value}</p>
          <p className="text-gray-500 text-xs mt-1">{subtitle}</p>
        </div>
        <span className="text-3xl">{icon}</span>
      </div>
    </div>
  );
}

function QuickActionCard({
  title,
  description,
  href,
  icon,
}: {
  title: string;
  description: string;
  href: string;
  icon: string;
}) {
  return (
    <a
      href={href}
      className="bg-white rounded-lg shadow p-4 hover:shadow-lg transition-shadow hover:border-blue-300 border border-transparent cursor-pointer"
    >
      <div className="flex items-start gap-3">
        <span className="text-3xl">{icon}</span>
        <div>
          <h4 className="font-semibold text-gray-900">{title}</h4>
          <p className="text-gray-600 text-sm">{description}</p>
        </div>
      </div>
    </a>
  );
}
