import React from 'react';
import { useAudit } from '../context/AuditContext';

export const Competitors: React.FC = () => {
    const { activeAudit } = useAudit();

    if (!activeAudit) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <i className="fa-solid fa-users-slash text-6xl mb-4 text-slate-200"></i>
                <h2 className="text-xl font-bold text-slate-600">Nenhuma Análise Disponível</h2>
                <p>Realize uma auditoria para ver os dados dos concorrentes.</p>
            </div>
        );
    }

    const { competitors } = activeAudit;

    return (
        <div className="animate-fade-in space-y-6 overflow-y-auto h-full p-1">
            <header>
                <h1 className="text-2xl font-bold text-slate-800">Análise Competitiva</h1>
                <p className="text-slate-500 text-sm">Comparativo direto com os líderes da região.</p>
            </header>

            {/* Gap Analysis Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="glass-panel p-6 rounded-xl shadow-sm border-l-4 border-blue-500">
                    <div className="text-slate-500 text-xs font-semibold uppercase">Review Gap</div>
                    <div className="text-3xl font-bold mt-2 text-slate-800">{competitors.gap.reviewGap}</div>
                    <p className="text-xs text-slate-400 mt-2">Reviews necessários para o #1</p>
                </div>
                <div className="glass-panel p-6 rounded-xl shadow-sm border-l-4 border-yellow-500">
                    <div className="text-slate-500 text-xs font-semibold uppercase">Rating Gap</div>
                    <div className="text-3xl font-bold mt-2 text-slate-800">{competitors.gap.ratingGap.toFixed(1)}</div>
                    <p className="text-xs text-slate-400 mt-2">Diferença de nota para o líder</p>
                </div>
                <div className="glass-panel p-6 rounded-xl shadow-sm border-l-4 border-purple-500">
                    <div className="text-slate-500 text-xs font-semibold uppercase">Categorias Perdidas</div>
                    <div className="text-3xl font-bold mt-2 text-slate-800">{competitors.gap.missingCategories.length}</div>
                    <p className="text-xs text-slate-400 mt-2">Oportunidades de expansão</p>
                </div>
            </div>

            {/* Detailed Competitors Table */}
            <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="p-6 border-b border-slate-100">
                    <h3 className="font-bold text-slate-800">Ranking Local</h3>
                </div>
                <div className="overflow-x-auto">
                    <table className="w-full text-sm text-left">
                        <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-xs">
                            <tr>
                                <th className="px-6 py-4">Posição</th>
                                <th className="px-6 py-4">Empresa</th>
                                <th className="px-6 py-4">Rating</th>
                                <th className="px-6 py-4">Reviews</th>
                                <th className="px-6 py-4">Categoria Principal</th>
                                <th className="px-6 py-4">Freq. Posts</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {competitors.topList.map((comp, idx) => (
                                <tr key={idx} className="hover:bg-slate-50 transition-colors">
                                    <td className="px-6 py-4">
                                        <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${idx === 0 ? 'bg-yellow-100 text-yellow-700' : idx === 1 ? 'bg-slate-100 text-slate-700' : 'bg-orange-50 text-orange-700'}`}>
                                            #{idx + 1}
                                        </div>
                                    </td>
                                    <td className="px-6 py-4 font-bold text-slate-700">{comp.name}</td>
                                    <td className="px-6 py-4 flex items-center gap-1">
                                        <span className="font-bold">{comp.rating}</span>
                                        <i className="fa-solid fa-star text-yellow-400 text-xs"></i>
                                    </td>
                                    <td className="px-6 py-4 text-slate-600">{comp.reviews}</td>
                                    <td className="px-6 py-4">
                                        <span className="bg-blue-50 text-blue-700 px-2 py-1 rounded-md text-xs font-bold border border-blue-100">
                                            {comp.primaryCategory}
                                        </span>
                                    </td>
                                    <td className="px-6 py-4">
                                        <span className={`text-xs font-bold ${comp.postsFrequency.toLowerCase().includes('alta') ? 'text-green-600' : 'text-slate-400'}`}>
                                            {comp.postsFrequency}
                                        </span>
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            </div>

             {/* Strategy Recommendations */}
             <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-xl p-8 text-white">
                <div className="flex flex-col md:flex-row gap-8 items-start">
                    <div className="flex-1">
                        <h3 className="text-xl font-bold mb-2 text-white">Estratégia para Superar a Concorrência</h3>
                        <p className="text-slate-300 text-sm leading-relaxed mb-6">
                            Identificamos que seus concorrentes principais focam muito em <strong>{competitors.topList[0]?.primaryCategory}</strong> e possuem uma frequência de postagem <strong>{competitors.topList[0]?.postsFrequency}</strong>.
                            Para superá-los, você deve focar em aumentar sua velocidade de aquisição de reviews e adicionar as categorias faltantes.
                        </p>

                        <div className="flex flex-wrap gap-3">
                             {competitors.gap.missingCategories.map((cat, i) => (
                                <span key={i} className="px-3 py-1.5 bg-white/10 border border-white/20 rounded-lg text-xs font-bold flex items-center gap-2">
                                    <i className="fa-solid fa-plus text-green-400"></i> {cat}
                                </span>
                             ))}
                        </div>
                    </div>
                    <div className="bg-white/5 p-6 rounded-lg border border-white/10 min-w-[250px]">
                        <p className="text-slate-400 text-xs font-bold uppercase mb-2">Meta de Crescimento</p>
                        <div className="text-3xl font-bold text-green-400 mb-1">+{Math.ceil(competitors.gap.reviewGap * 1.2)} Reviews</div>
                        <p className="text-xs text-slate-500">Recomendado para os próximos 90 dias</p>
                    </div>
                </div>
            </div>
        </div>
    );
};
