import { Outlet, useSearchParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { LogOut, LayoutGrid, Vote, Users, History, ClipboardCheck } from 'lucide-react';

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = searchParams.get('tab') || 'overview';

  const navItems = [
    { id: 'overview', label: 'Tableau de bord', icon: LayoutGrid },
    { id: 'elections', label: 'Scrutins & Candidats', icon: Vote },
    { id: 'evaluations', label: 'Évaluations pédagogiques', icon: ClipboardCheck },
    { id: 'users', label: 'Étudiants & Import CSV', icon: Users },
    { id: 'audit', label: 'Journal d\'audit', icon: History },
  ];

  const handleNav = (id) => {
    setSearchParams({ tab: id });
  };

  return (
    <div className="min-h-screen bg-[#F3F4F6] text-slate-900 flex flex-col">
      {/* Bandeau supérieur institutionnel blanc */}
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img src="/emsi_logo.png" alt="EMSI" className="h-8 w-auto object-contain" />
            <span className="hidden sm:inline-block h-4 w-px bg-slate-300" />
            <span className="hidden sm:inline-block text-xs font-semibold text-slate-600 uppercase tracking-wide">
              Administration des Scrutins
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs">
            <div className="hidden sm:flex items-center gap-2.5 pr-1">
              <div className="w-7 h-7 rounded-full bg-[#ECFDF5] text-[#118348] flex items-center justify-center text-[11px] font-bold">
                {user?.prenom?.[0]}
                {user?.nom?.[0]}
              </div>
              <div className="leading-tight">
                <p className="font-semibold text-slate-800">
                  {user?.prenom} {user?.nom}
                </p>
                <p className="font-mono text-[10px] text-slate-500">{user?.matricule}</p>
              </div>
            </div>
            <button
              onClick={logout}
              title="Se déconnecter"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded border border-slate-200 bg-slate-50 hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-slate-600 font-medium transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Déconnexion</span>
            </button>
          </div>
        </div>

        {/* Barre de navigation horizontale verte EMSI */}
        <nav className="bg-[#118348] text-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 flex overflow-x-auto">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNav(item.id)}
                  className={`flex items-center gap-2 px-4 py-3 text-xs font-semibold whitespace-nowrap border-b-2 transition-colors ${
                    isActive
                      ? 'bg-[#0c6436] border-white text-white'
                      : 'border-transparent text-emerald-50/90 hover:bg-[#0e703d] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </div>
        </nav>
      </header>

      {/* Zone de travail principale */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6">
        <Outlet context={{ activeTab, setActiveTab: handleNav }} />
      </main>

      <footer className="bg-white border-t border-slate-200 py-3 px-6 text-center text-[11px] text-slate-400">
        École Marocaine des Sciences de l&apos;Ingénieur - Plateforme de vote électronique sécurisée
      </footer>
    </div>
  );
}
