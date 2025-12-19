import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { ChartDataPoint, ViewState } from '../types';
import { useAudit } from '../context/AuditContext';

const data: ChartDataPoint[] = [
    { name: 'Jan', value: 1200 }, { name: 'Fev', value: 1350 }, { name: 'Mar', value: 1100 },
    { name: 'Abr', value: 1400 }, { name: 'Mai', value: 1600 }, { name: 'Jun', value: 1900 },
    { name: 'Jul', value: 2100 }, { name: 'Ago', value: 2050 }, { name: 'Set', value: 2300 },
    { name: 'Out', value: 2800 }, { name: 'Nov', value: 3100 }, { name: 'Dez', value: 3500 },
    { name: 'Jan', value: 3400 }, { name: 'Fev', value: 3600 }, { name: 'Mar', value: 3800 },
    { name: 'Abr', value: 4200 }, { name: 'Mai', value: 4500 }, { name: 'Jun', value: 4800 },
];

interface DashboardProps {
    onChangeView: (view: ViewState) => void;
    onOpenAudit?: () => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ onChangeView, onOpenAudit }) => {
    const { audits, setActiveAudit, deleteAudit } = useAudit();

    const handleAuditClick = (audit: any) => {
        setActiveAudit(audit);
        if (onOpenAudit) onOpenAudit();
    };

    // Calculate dynamic stats
    const totalLocations = audits.length;
    const avgScore = totalLocations > 0
        ? Math.round(audits.reduce((acc, curr) => acc + curr.score, 0) / totalLocations)
        : 0;

    // Calculate total pending reviews (sum of gap)
    const totalPendingReviews = audits.reduce((acc, curr) => acc + (curr.competitors?.gap?.reviewGap || 0), 0);

    return (
        <div className="space-y-6 animate-fade-in">
            <header className="flex justify-between items-end mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Visão Geral da Agência</h1>
                    <p className="text-slate-500 text-sm mt-1">Bem-vindo ao ecossistema de gestão local.</p>
                </div>
                <button onClick={() => onChangeView('audit')} className="bg-blue-600 hover:bg-blue-700 text-white px-5 py-2.5 rounded-lg shadow-lg flex items-center gap-2 transition-all">
                    <i className="fa-solid fa-plus"></i> Nova Auditoria
                </button>
            </header>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <div className="glass-panel p-6 rounded-xl shadow-sm border-l-4 border-blue-500">
                    <div className="text-slate-500 text-xs font-semibold uppercase">Total de Locais</div>
                    <div className="text-3xl font-bold mt-2">{totalLocations}</div>
                    <div className="text-green-500 text-xs mt-2 flex items-center gap-1">
                        {totalLocations > 0 ? 'Auditorias Realizadas' : 'Nenhuma Auditoria'}
                    </div>
                </div>
                <div className="glass-panel p-6 rounded-xl shadow-sm border-l-4 border-green-500">
                    <div className="text-slate-500 text-xs font-semibold uppercase">Saúde Média (Score)</div>
                    <div className="text-3xl font-bold mt-2">{avgScore}%</div>
                    <div className="text-slate-400 text-xs mt-2">Meta: 90%</div>
                </div>
                <div className="glass-panel p-6 rounded-xl shadow-sm border-l-4 border-yellow-500">
                    <div className="text-slate-500 text-xs font-semibold uppercase">Reviews Gap (Total)</div>
                    <div className="text-3xl font-bold mt-2">{totalPendingReviews}</div>
                    <div
                        className="text-yellow-600 text-xs mt-2 font-medium cursor-pointer hover:underline"
                        onClick={() => onChangeView('reviews')}
                    >
                        Ver Detalhes
                    </div>
                </div>
                <div className="glass-panel p-6 rounded-xl shadow-sm border-l-4 border-purple-500">
                    <div className="text-slate-500 text-xs font-semibold uppercase">Visualizações (30d)</div>
                    <div className="text-3xl font-bold mt-2">1.2M</div>
                    <div className="text-green-500 text-xs mt-2 flex items-center gap-1"><i className="fa-solid fa-arrow-up"></i> +12% YoY</div>
                </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                 {/* Recent Audits List - NEW SECTION */}
                 <div className="lg:col-span-1 glass-panel p-6 rounded-xl shadow-sm flex flex-col h-96">
                    <h2 className="text-lg font-bold mb-4 text-slate-800">Histórico de Auditorias</h2>
                    <div className="flex-1 overflow-y-auto space-y-3 pr-2">
                        {audits.length === 0 ? (
                            <div className="text-center text-slate-400 py-8">
                                <i className="fa-solid fa-folder-open text-4xl mb-2"></i>
                                <p className="text-sm">Nenhuma auditoria encontrada.</p>
                            </div>
                        ) : (
                            audits.map((audit) => (
                                <div
                                    key={audit.id}
                                    className="p-3 border border-slate-100 rounded-lg hover:bg-slate-50 transition-colors cursor-pointer group relative"
                                    onClick={() => handleAuditClick(audit)}
                                >
                                    <div className="flex justify-between items-start">
                                        <div>
                                            <h3 className="font-bold text-slate-700 text-sm">{audit.businessName}</h3>
                                            <p className="text-xs text-slate-400">{new Date(audit.date).toLocaleDateString()}</p>
                                        </div>
                                        <span className={`text-xs font-bold px-2 py-0.5 rounded ${audit.score > 80 ? 'bg-green-100 text-green-700' : audit.score > 50 ? 'bg-orange-100 text-orange-700' : 'bg-red-100 text-red-700'}`}>
                                            {audit.score}
                                        </span>
                                    </div>
                                    <button
                                        onClick={(e) => { e.stopPropagation(); deleteAudit(audit.id); }}
                                        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-600 transition-opacity p-1"
                                        title="Excluir"
                                    >
                                        <i className="fa-solid fa-trash text-xs"></i>
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>

                {/* 18 Months Graph */}
                <div className="lg:col-span-2 glass-panel p-6 rounded-xl shadow-sm h-96 flex flex-col">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-lg font-bold">Histórico de Performance (18 Meses)</h2>
                        <select className="bg-slate-100 border-none text-sm rounded-md px-3 py-1 focus:ring-2 focus:ring-blue-500 outline-none">
                            <option>Visualizações de Perfil</option>
                            <option>Chamadas Telefônicas</option>
                            <option>Solicitações de Rota</option>
                        </select>
                    </div>
                    <div className="flex-1 w-full min-h-0">
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={data} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                                <defs>
                                    <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                                        <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                                />
                                <Area type="monotone" dataKey="value" stroke="#3b82f6" strokeWidth={3} fillOpacity={1} fill="url(#colorValue)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
        </div>
    );
};
