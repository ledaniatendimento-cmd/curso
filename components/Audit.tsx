import React, { useState, useEffect } from 'react';
import { GoogleGenAI } from "@google/genai";
import { AuditResult, ChecklistItem } from '../types';
import { useAudit } from '../context/AuditContext';
import { MarketRadar } from './MarketRadar';

type AuditTab = 'overview' | 'radar' | 'checklist' | 'competitors' | 'categories' | 'action' | 'roi';

export const Audit: React.FC = () => {
    const { addAudit, activeAudit } = useAudit();

    // States de Controle
    const [step, setStep] = useState<'input' | 'analyzing' | 'results'>('input');
    const [activeTab, setActiveTab] = useState<AuditTab>('overview');

    // Inputs
    const [businessName, setBusinessName] = useState('');
    const [profileLink, setProfileLink] = useState('');

    // Loading
    const [progress, setProgress] = useState(0);
    const [statusMessage, setStatusMessage] = useState('');

    // Resultados
    const [auditResult, setAuditResult] = useState<AuditResult | null>(null);
    const [animatedScore, setAnimatedScore] = useState(0);
    const [expandedIssues, setExpandedIssues] = useState<number[]>([]);

    // If activeAudit exists (loaded from history), show it immediately
    useEffect(() => {
        if (activeAudit) {
            setAuditResult(activeAudit);
            setStep('results');
        } else {
            // Reset if no active audit (new audit mode)
            setStep('input');
            setAuditResult(null);
            setBusinessName('');
            setProfileLink('');
        }
    }, [activeAudit]);

    const toggleIssue = (index: number) => {
        setExpandedIssues(prev =>
            prev.includes(index) ? prev.filter(i => i !== index) : [...prev, index]
        );
    };

    const updateProgress = (msg: string, percent: number) => {
        setStatusMessage(msg);
        setProgress(percent);
    };

    const startAudit = async () => {
        const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
        if (!apiKey) {
            alert("Chave de API não configurada.");
            return;
        }

        if (!businessName && !profileLink) {
            alert("Por favor, forneça o Nome da Empresa ou o Link do Perfil.");
            return;
        }

        setStep('analyzing');

        const ai = new GoogleGenAI({ apiKey: apiKey });

        try {
            // FASE 1: SEARCH GROUNDING (Reputação, Site, Diretórios)
            updateProgress("🔍 Rastreando pegada digital e reputação...", 15);
            const searchPrompt = `Busque dados REAIS sobre a empresa "${businessName}" ${profileLink ? `(Link: ${profileLink})` : ''}.
            Verifique: Existência de Website, Redes Sociais ativas (Instagram/Facebook - data último post), Reclame Aqui, e consistência NAP (Nome, Endereço, Telefone) em diretórios.`;

            const searchResp = await ai.models.generateContent({
                model: 'gemini-2.0-flash-thinking-exp-01-21',
                contents: { parts: [{ text: searchPrompt }] },
                config: { tools: [{ googleSearch: {} }] }
            });
            const searchData = searchResp.text;

            // FASE 2: MAPS GROUNDING (Dados Técnicos e Concorrentes)
            // IMPORTANTE: Aqui removemos qualquer formato JSON da config para evitar erro com tool googleMaps
            updateProgress("📍 Analisando perfil técnico e concorrentes no Maps...", 40);
            const mapsPrompt = `Para a empresa "${businessName}" em "${profileLink || 'Localização desconhecida'}":
            1. Extraia DETALHES TÉCNICOS: Categorias, Atributos, Horários, Qtd Fotos, Qtd Reviews, Posts recentes, Perguntas e Respostas.
            2. Encontre 5 CONCORRENTES DIRETOS na mesma região e categoria. Extraia seus ratings, reviews e categorias.

            RETORNE APENAS TEXTO DESCRITIVO COM OS DADOS ENCONTRADOS. NÃO INVENTE DADOS.`;

            const mapsResp = await ai.models.generateContent({
                model: 'gemini-2.0-flash-thinking-exp-01-21',
                contents: { parts: [{ text: mapsPrompt }] },
                config: { tools: [{ googleMaps: {} }] }
            });
            const mapsData = mapsResp.text;

            // FASE 3: THINKING MODE (Cálculo de Score e Estratégia)
            // Aqui usamos o gemini-3-pro-preview SEM tools, apenas processando os dados de texto das fases anteriores.
            updateProgress("🧠 Gemini Pro calculando Score (0-100) e ROI...", 75);

            const strategicPrompt = `Atue como um Auditor Sênior de SEO Local.

            DADOS SEARCH (Brutos): ${searchData}
            DADOS MAPS (Brutos): ${mapsData}

            TAREFA: Gerar um JSON estrito para o relatório de auditoria GBP baseado APENAS nos dados acima.

            1. CALCULE O SCORE (0-100) seguindo ESTRITAMENTE estas regras. Some os pontos se a condição for verdadeira baseada nos dados encontrados:
               - Perfil Verificado: +15
               - Foto de Capa Profissional (existe?): +10
               - Fotos 360 existentes: +10
               - Mais de 20 fotos totais: +8
               - Horários completos preenchidos: +7
               - Categorias secundárias (tem pelo menos 3?): +8
               - Atributos preenchidos (tem pelo menos 5?): +7
               - Taxa de resposta de reviews > 80%: +10
               - Tem reviews recentes (<30 dias): +5
               - Tem posts recentes (<30 dias): +10
               - Seção de Perguntas e Respostas ativa: +5
               - Website linkado no perfil: +5

            2. ANALISE CONCORRENTES:
               - Compare com os dados encontrados dos 5 concorrentes. Calcule o "Review Gap" (quantos reviews faltam para alcançar o líder).
               - Identifique categorias que eles usam e o cliente não.

            3. COORDENADAS E MAPA:
               - Tente identificar a Latitude e Longitude aproximada da empresa e dos concorrentes baseado nos endereços encontrados.

            3. PLANO DE AÇÃO E ROI:
               - Estime perda de tráfego baseada no Score.
               - Crie ações corretivas para cada item que não pontuou no Score.

            FORMATO JSON ESPERADO:
            {
              "businessName": "Nome",
              "businessAddress": "Endereço Completo",
              "businessLocation": { "lat": number, "lng": number },
              "score": número (soma dos pontos),
              "summary": "Resumo executivo de 2 linhas.",
              "trafficLoss": número (estimativa %),
              "alerts": ["Lista de strings com alertas críticos (ex: 'Sem posts há 45 dias')"],
              "checklist": [
                { "label": "Perfil Verificado", "status": "success"|"warning"|"error", "scoreImpact": 15, "value": "Verificado", "tip": "Dica se falhar" },
                ... (repita para todos os itens do score)
              ],
              "competitors": {
                "topList": [ { "name": "", "rating": 0, "reviews": 0, "rank": 1, "primaryCategory": "", "postsFrequency": "Alta/Baixa", "location": { "lat": 0, "lng": 0 } } ],
                "gap": { "reviewGap": 0, "ratingGap": 0, "missingCategories": ["cat1", "cat2"] }
              },
              "categories": {
                "currentPrimary": "",
                "currentSecondary": [],
                "recommendedAdditions": [],
                "competitorStrategies": ["Explicação de como concorrentes usam categorias"]
              },
              "roi": {
                "monthlyLoss": "R$ Valor",
                "potentialRevenue": "R$ Valor",
                "metrics": [ { "label": "Chamadas/mês", "current": "10", "projected": "35", "growth": "+250%" } ]
              },
              "issues": [
                 ... (use a estrutura padrão de AuditIssue com actionPlan detalhado)
              ]
            }`;

            const strategicResponse = await ai.models.generateContent({
                model: 'gemini-2.0-flash-thinking-exp-01-21',
                contents: { parts: [{ text: strategicPrompt }] },
                config: {
                    responseMimeType: "application/json",
                }
            });

            const rawJson = strategicResponse.text || "{}";
            const jsonString = rawJson.match(/\{[\s\S]*\}/)?.[0] || "{}";
            const resultData = JSON.parse(jsonString);

            // Validação simples
            if (!resultData.checklist) throw new Error("Dados incompletos.");

            // Add Metadata for Persistence
            resultData.id = crypto.randomUUID();
            resultData.date = new Date().toISOString();

            setAuditResult(resultData);

            // SAVE TO HISTORY
            addAudit(resultData);

            updateProgress("✅ Relatório Gerado com Sucesso!", 100);
            setTimeout(() => setStep('results'), 800);

        } catch (error) {
            console.error(error);
            alert("Não foi possível concluir a auditoria. Tente novamente.");
            setStep('input');
        }
    };

    // Efeito Score
    useEffect(() => {
        if (step === 'results' && auditResult) {
            let current = 0;
            const target = auditResult.score;
            const timer = setInterval(() => {
                current += 1;
                setAnimatedScore(current);
                if (current >= target) clearInterval(timer);
            }, 15);
            return () => clearInterval(timer);
        }
    }, [step, auditResult]);

    // Helpers UI
    const getStatusColor = (status: string) => {
        switch(status) {
            case 'success': return 'bg-green-100 text-green-700 border-green-200';
            case 'warning': return 'bg-yellow-100 text-yellow-700 border-yellow-200';
            case 'error': return 'bg-red-100 text-red-700 border-red-200';
            default: return 'bg-slate-100 text-slate-700 border-slate-200';
        }
    };

    const getStatusIcon = (status: string) => {
        switch(status) {
            case 'success': return 'fa-check-circle';
            case 'warning': return 'fa-exclamation-circle';
            case 'error': return 'fa-times-circle';
            default: return 'fa-circle';
        }
    };

    // Sub-renderers para as Abas
    const renderOverview = () => (
        <div className="animate-fade-in space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* Score Big Card */}
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col items-center justify-center relative overflow-hidden">
                    <h3 className="text-slate-500 font-bold uppercase text-xs mb-4 tracking-wider">GBP Health Score</h3>
                    <div className="relative w-48 h-48">
                        <svg className="w-full h-full transform -rotate-90">
                            <circle cx="96" cy="96" r="80" stroke="#f1f5f9" strokeWidth="12" fill="none" />
                            <circle
                                cx="96" cy="96" r="80"
                                stroke={animatedScore > 80 ? '#22c55e' : animatedScore > 50 ? '#f59e0b' : '#ef4444'}
                                strokeWidth="12" fill="none"
                                strokeDasharray={502}
                                strokeDashoffset={502 - (502 * animatedScore) / 100}
                                strokeLinecap="round"
                                className="transition-all duration-1000 ease-out"
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-5xl font-black text-slate-800">{animatedScore}</span>
                            <span className="text-sm font-bold text-slate-400">/ 100</span>
                        </div>
                    </div>
                    <div className="mt-4 text-center">
                        <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase ${animatedScore > 80 ? 'bg-green-100 text-green-700' : 'bg-orange-100 text-orange-700'}`}>
                            {animatedScore > 80 ? 'Excelente' : animatedScore > 50 ? 'Atenção Necessária' : 'Crítico'}
                        </span>
                    </div>
                </div>

                {/* Critical Alerts */}
                <div className="md:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-200 flex flex-col">
                    <h3 className="text-slate-700 font-bold flex items-center gap-2 mb-4">
                        <i className="fa-solid fa-bell text-red-500 animate-swing"></i>
                        Alertas Críticos de Performance
                    </h3>
                    <div className="flex-1 space-y-3 overflow-y-auto">
                        {auditResult?.alerts.length === 0 ? (
                            <div className="flex items-center gap-3 p-4 bg-green-50 rounded-xl border border-green-100 text-green-700">
                                <i className="fa-solid fa-check-circle text-xl"></i>
                                <span className="font-medium">Nenhum alerta crítico encontrado!</span>
                            </div>
                        ) : (
                            auditResult?.alerts.map((alert, idx) => (
                                <div key={idx} className="flex items-start gap-3 p-3 bg-red-50 rounded-xl border border-red-100">
                                    <i className="fa-solid fa-triangle-exclamation text-red-500 mt-1"></i>
                                    <div>
                                        <p className="text-red-800 font-bold text-sm">{alert}</p>
                                        <p className="text-red-600 text-xs mt-0.5">Impacta diretamente seu ranking local.</p>
                                    </div>
                                    <button
                                        onClick={() => setActiveTab('action')}
                                        className="ml-auto text-xs bg-white text-red-600 px-3 py-1.5 rounded-lg border border-red-200 font-bold hover:bg-red-600 hover:text-white transition-colors"
                                    >
                                        Corrigir
                                    </button>
                                </div>
                            ))
                        )}
                    </div>
                </div>
            </div>

            {/* Financial Summary */}
            <div className="bg-gradient-to-r from-slate-900 to-slate-800 rounded-2xl p-6 text-white shadow-lg">
                <div className="flex flex-col md:flex-row justify-between items-center gap-6">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-full bg-white/10 flex items-center justify-center">
                            <i className="fa-solid fa-wallet text-2xl text-yellow-400"></i>
                        </div>
                        <div>
                            <p className="text-slate-400 text-xs font-bold uppercase">Prejuízo Mensal Estimado</p>
                            <p className="text-2xl font-bold">{auditResult?.roi.monthlyLoss}</p>
                        </div>
                    </div>
                    <div className="h-10 w-px bg-white/20 hidden md:block"></div>
                    <div>
                        <p className="text-slate-400 text-xs font-bold uppercase">Potencial de Faturamento</p>
                        <p className="text-2xl font-bold text-green-400">{auditResult?.roi.potentialRevenue}</p>
                    </div>
                    <button
                        onClick={() => setActiveTab('roi')}
                        className="bg-white/10 hover:bg-white/20 px-6 py-2 rounded-lg font-bold text-sm transition-all flex items-center gap-2"
                    >
                        Ver Projeção <i className="fa-solid fa-arrow-right"></i>
                    </button>
                </div>
            </div>
        </div>
    );

    const renderChecklist = () => (
        <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden animate-fade-in">
            <div className="p-6 border-b border-slate-100 bg-slate-50/50">
                <h3 className="font-bold text-slate-800">Checklist Fatorial (Algoritmo de Ranking)</h3>
                <p className="text-sm text-slate-500">Cada item impacta diretamente seu posicionamento no Google Maps.</p>
            </div>
            <div className="divide-y divide-slate-100">
                {auditResult?.checklist.map((item, idx) => (
                    <div key={idx} className="p-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                        <div className={`w-10 h-10 rounded-full flex items-center justify-center flex-shrink-0 ${getStatusColor(item.status)}`}>
                            <i className={`fa-solid ${getStatusIcon(item.status)} text-lg`}></i>
                        </div>
                        <div className="flex-1">
                            <div className="flex justify-between mb-1">
                                <h4 className="font-bold text-slate-700">{item.label}</h4>
                                <span className={`text-xs font-bold px-2 py-0.5 rounded ${item.scoreImpact > 0 ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-500'}`}>
                                    +{item.scoreImpact} pts
                                </span>
                            </div>
                            <div className="flex items-center gap-2 text-sm text-slate-500">
                                <span>Status Atual: <strong className="text-slate-700">{item.value}</strong></span>
                                {item.status !== 'success' && item.tip && (
                                    <span className="hidden md:inline-flex items-center gap-1 text-orange-600 bg-orange-50 px-2 rounded text-xs">
                                        <i className="fa-regular fa-lightbulb"></i> {item.tip}
                                    </span>
                                )}
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );

    const renderCompetitors = () => (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                    <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                        <i className="fa-solid fa-trophy text-yellow-500"></i>
                        Top 5 Concorrentes
                    </h3>
                    <div className="space-y-4">
                        {auditResult?.competitors.topList.map((comp, idx) => (
                            <div key={idx} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl border border-slate-100">
                                <div className="flex items-center gap-3">
                                    <div className="w-6 h-6 bg-slate-200 rounded-full flex items-center justify-center text-xs font-bold text-slate-600">#{idx + 1}</div>
                                    <div>
                                        <p className="font-bold text-sm text-slate-800">{comp.name}</p>
                                        <p className="text-xs text-slate-500">{comp.reviews} reviews • {comp.rating}★</p>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <span className="block text-xs font-bold text-slate-600">{comp.primaryCategory}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-blue-50 p-6 rounded-2xl border border-blue-100">
                        <h3 className="text-blue-800 font-bold mb-2">Review Gap (Déficit de Prova Social)</h3>
                        <p className="text-sm text-blue-600 mb-4">Você precisa de <strong className="text-blue-800">{auditResult?.competitors.gap.reviewGap} novos reviews</strong> para alcançar o líder do mercado.</p>
                        <div className="w-full bg-blue-200 rounded-full h-2.5">
                            <div className="bg-blue-600 h-2.5 rounded-full" style={{ width: '15%' }}></div>
                        </div>
                        <div className="flex justify-between text-xs mt-1 font-medium text-blue-500">
                            <span>Você</span>
                            <span>Líder</span>
                        </div>
                    </div>

                    <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-sm">
                        <h3 className="font-bold text-slate-800 mb-3">Oportunidade de Categorias</h3>
                        <p className="text-sm text-slate-500 mb-3">Categorias que seus concorrentes usam e você não:</p>
                        <div className="flex flex-wrap gap-2">
                            {auditResult?.competitors.gap.missingCategories.length === 0 ? (
                                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Nenhuma (Ótimo!)</span>
                            ) : (
                                auditResult?.competitors.gap.missingCategories.map((cat, i) => (
                                    <span key={i} className="px-3 py-1 bg-purple-100 text-purple-700 text-xs font-bold rounded-full border border-purple-200">
                                        + {cat}
                                    </span>
                                ))
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );

    const renderActionPlan = () => (
        <div className="space-y-4 animate-fade-in">
            {auditResult?.issues.map((issue, idx) => {
                const isExpanded = expandedIssues.includes(idx);
                return (
                    <div key={idx} className={`bg-white rounded-xl border transition-all ${isExpanded ? 'shadow-md border-blue-300' : 'border-slate-200 hover:border-blue-300'}`}>
                        <div className="p-5 cursor-pointer flex justify-between items-center" onClick={() => toggleIssue(idx)}>
                            <div className="flex items-center gap-4">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center text-sm ${issue.severity === 'critical' ? 'bg-red-100 text-red-600' : issue.severity === 'high' ? 'bg-orange-100 text-orange-600' : 'bg-blue-100 text-blue-600'}`}>
                                    <i className={`fa-solid ${issue.severity === 'critical' ? 'fa-triangle-exclamation' : 'fa-info-circle'}`}></i>
                                </div>
                                <div>
                                    <h4 className="font-bold text-slate-800">{issue.title}</h4>
                                    <p className="text-xs text-slate-500">{issue.timeToFix} • {issue.expectedResult}</p>
                                </div>
                            </div>
                            <i className={`fa-solid fa-chevron-down text-slate-300 transition-transform ${isExpanded ? 'rotate-180 text-blue-500' : ''}`}></i>
                        </div>
                        {isExpanded && (
                            <div className="border-t border-slate-100 p-5 bg-slate-50/50 rounded-b-xl">
                                <div className="bg-white p-4 rounded-lg border border-slate-200 mb-4 shadow-sm">
                                    <p className="text-sm font-bold text-red-600 flex items-center gap-2">
                                        <i className="fa-solid fa-sack-dollar"></i> {issue.financialImpact}
                                    </p>
                                    <p className="text-sm text-slate-600 mt-2">{issue.description}</p>
                                </div>
                                <h5 className="text-xs font-bold text-slate-500 uppercase mb-3 ml-1">Passo a Passo</h5>
                                <div className="space-y-3">
                                    {issue.actionPlan.map((step, sIdx) => (
                                        <div key={sIdx} className="flex gap-3">
                                            <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-xs font-bold flex-shrink-0">{sIdx + 1}</div>
                                            <div>
                                                <p className="text-sm font-bold text-slate-800">{step.action}</p>
                                                <p className="text-sm text-slate-500">{step.detail}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );

    return (
        <div className="h-full flex flex-col bg-slate-50 overflow-y-auto">
            {/* Input View */}
            {step === 'input' && (
                <div className="flex flex-col items-center justify-center min-h-full p-6 animate-fade-in">
                    <div className="max-w-xl w-full bg-white p-8 rounded-3xl shadow-xl border border-slate-100">
                        <div className="text-center mb-8">
                            <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-600 text-white rounded-2xl mb-4 shadow-lg shadow-blue-200">
                                <i className="fa-solid fa-magnifying-glass-chart text-3xl"></i>
                            </div>
                            <h1 className="text-2xl font-bold text-slate-800">Auditoria GBP Inteligente</h1>
                            <p className="text-slate-500 mt-2">Score algorítmico, análise de concorrentes e ROI.</p>
                        </div>

                        <div className="space-y-4">
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Nome do Negócio</label>
                                <input
                                    type="text"
                                    value={businessName}
                                    onChange={(e) => setBusinessName(e.target.value)}
                                    placeholder="Ex: Barber Shop Styles"
                                    className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                />
                            </div>
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1">Link do Perfil (Opcional)</label>
                                <input
                                    type="text"
                                    value={profileLink}
                                    onChange={(e) => setProfileLink(e.target.value)}
                                    placeholder="https://maps.app.goo.gl/..."
                                    className="w-full mt-1 p-4 bg-slate-50 border border-slate-200 rounded-xl outline-none focus:ring-2 focus:ring-blue-500 font-medium"
                                />
                            </div>
                            <button
                                onClick={startAudit}
                                className="w-full bg-slate-900 text-white font-bold py-4 rounded-xl shadow-lg hover:bg-slate-800 transition-all flex items-center justify-center gap-2 mt-4"
                            >
                                Iniciar Análise Completa <i className="fa-solid fa-arrow-right"></i>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Analyzing View */}
            {step === 'analyzing' && (
                <div className="flex flex-col items-center justify-center h-full animate-fade-in text-center p-8">
                    <div className="w-64 bg-slate-200 rounded-full h-2 mb-8 overflow-hidden">
                        <div className="bg-blue-600 h-full transition-all duration-500" style={{ width: `${progress}%` }}></div>
                    </div>
                    <h2 className="text-2xl font-bold text-slate-800 mb-2">Processando Dados...</h2>
                    <p className="text-slate-500 font-medium animate-pulse">{statusMessage}</p>

                    <div className="mt-12 grid grid-cols-3 gap-8 max-w-2xl w-full">
                        <div className={`transition-opacity duration-500 ${progress > 10 ? 'opacity-100' : 'opacity-30'}`}>
                            <i className="fa-brands fa-google text-4xl text-blue-500 mb-2"></i>
                            <p className="text-xs font-bold text-slate-600">Search Data</p>
                        </div>
                        <div className={`transition-opacity duration-500 ${progress > 40 ? 'opacity-100' : 'opacity-30'}`}>
                            <i className="fa-solid fa-map-location-dot text-4xl text-green-500 mb-2"></i>
                            <p className="text-xs font-bold text-slate-600">Maps Intel</p>
                        </div>
                        <div className={`transition-opacity duration-500 ${progress > 70 ? 'opacity-100' : 'opacity-30'}`}>
                            <i className="fa-solid fa-brain text-4xl text-purple-500 mb-2"></i>
                            <p className="text-xs font-bold text-slate-600">AI Analysis</p>
                        </div>
                    </div>
                </div>
            )}

            {/* Results View */}
            {step === 'results' && auditResult && (
                <div className="flex flex-col h-full">
                    {/* Top Bar */}
                    <div className="bg-white border-b border-slate-200 p-4 md:px-8 flex flex-col md:flex-row justify-between items-center gap-4 flex-shrink-0">
                        <div>
                            <h1 className="text-xl font-bold text-slate-800">{auditResult.businessName}</h1>
                            <p className="text-xs text-slate-500">{auditResult.summary}</p>
                        </div>
                        <div className="flex gap-2">
                            <button onClick={() => {
                                // "Nova Busca" now means going back to input mode.
                                // We might also want to clear the active audit in context if user wants to start fresh,
                                // but for now we just reset local state to input.
                                setStep('input');
                                setBusinessName('');
                                setProfileLink('');
                            }} className="px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-50 rounded-lg">Nova Busca</button>
                            <button className="px-4 py-2 text-sm font-bold bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 flex items-center gap-2">
                                <i className="fa-solid fa-file-pdf"></i> Exportar PDF
                            </button>
                        </div>
                    </div>

                    {/* Navigation Tabs */}
                    <div className="bg-white border-b border-slate-200 px-4 md:px-8 overflow-x-auto flex-shrink-0">
                        <div className="flex gap-6 min-w-max">
                            {[
                                { id: 'overview', label: 'Visão Geral', icon: 'fa-chart-pie' },
                                { id: 'radar', label: 'Radar do Mercado', icon: 'fa-map-location-dot' },
                                { id: 'checklist', label: 'Checklist', icon: 'fa-list-check' },
                                { id: 'competitors', label: 'Concorrentes', icon: 'fa-users-viewfinder' },
                                { id: 'action', label: 'Plano de Ação', icon: 'fa-clipboard-list' },
                                { id: 'roi', label: 'Projeções ROI', icon: 'fa-chart-line' }
                            ].map((tab) => (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id as AuditTab)}
                                    className={`py-4 text-sm font-bold flex items-center gap-2 border-b-2 transition-colors ${activeTab === tab.id ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                                >
                                    <i className={`fa-solid ${tab.icon}`}></i> {tab.label}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Content Area */}
                    <div className="flex-1 overflow-y-auto p-4 md:p-8">
                        <div className="max-w-6xl mx-auto">
                            {activeTab === 'overview' && renderOverview()}
                            {activeTab === 'radar' && (
                                <div className="space-y-6 animate-fade-in">
                                    <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-200">
                                        <h3 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                                            <i className="fa-solid fa-map-location-dot text-blue-500"></i>
                                            Radar de Posicionamento
                                        </h3>
                                        <p className="text-slate-500 text-sm mb-4">Visualização espacial da sua empresa em relação aos concorrentes encontrados.</p>

                                        {/* Market Radar Map */}
                                        <MarketRadar audit={auditResult} />
                                    </div>
                                </div>
                            )}
                            {activeTab === 'checklist' && renderChecklist()}
                            {activeTab === 'competitors' && renderCompetitors()}
                            {activeTab === 'action' && renderActionPlan()}
                            {activeTab === 'roi' && (
                                <div className="space-y-6 animate-fade-in">
                                    <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 text-center">
                                        <h3 className="text-2xl font-bold text-slate-800 mb-2">Potencial de Crescimento</h3>
                                        <p className="text-slate-500 mb-8 max-w-2xl mx-auto">Ao implementar as correções sugeridas, projetamos o seguinte crescimento nos próximos 6 meses.</p>

                                        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                                            {auditResult.roi.metrics.map((metric, idx) => (
                                                <div key={idx} className="bg-slate-50 p-6 rounded-xl border border-slate-100">
                                                    <p className="text-slate-500 font-bold uppercase text-xs mb-2">{metric.label}</p>
                                                    <div className="flex items-end justify-center gap-2">
                                                        <span className="text-3xl font-bold text-slate-400 line-through decoration-red-400 decoration-2">{metric.current}</span>
                                                        <i className="fa-solid fa-arrow-right text-slate-300 mb-2"></i>
                                                        <span className="text-4xl font-black text-blue-600">{metric.projected}</span>
                                                    </div>
                                                    <div className="mt-3 inline-block bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs font-bold">
                                                        {metric.growth}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            )}
                            {activeTab === 'categories' && (
                                <div className="bg-white p-8 rounded-2xl shadow-sm border border-slate-200 animate-fade-in">
                                    <h3 className="font-bold text-slate-800 text-lg mb-6">Estratégia de Categorias</h3>

                                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                                        <div>
                                            <h4 className="text-xs font-bold text-slate-500 uppercase mb-3">Sua Configuração Atual</h4>
                                            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
                                                <div className="mb-4">
                                                    <span className="text-xs text-slate-400 block mb-1">Categoria Primária</span>
                                                    <span className="font-bold text-blue-700 text-lg">{auditResult.categories.currentPrimary}</span>
                                                </div>
                                                <div>
                                                    <span className="text-xs text-slate-400 block mb-1">Secundárias</span>
                                                    <div className="flex flex-wrap gap-2">
                                                        {auditResult.categories.currentSecondary.map((cat, i) => (
                                                            <span key={i} className="px-3 py-1 bg-white border border-slate-200 rounded-full text-xs font-medium text-slate-600">{cat}</span>
                                                        ))}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h4 className="text-xs font-bold text-slate-500 uppercase mb-3">Recomendação da IA</h4>
                                            <div className="p-4 bg-purple-50 rounded-xl border border-purple-100 h-full">
                                                <div className="flex items-start gap-3 mb-4">
                                                    <i className="fa-solid fa-wand-magic-sparkles text-purple-600 mt-1"></i>
                                                    <p className="text-sm text-purple-800 leading-relaxed">{auditResult.categories.competitorStrategies[0]}</p>
                                                </div>
                                                <hr className="border-purple-200 mb-4" />
                                                <span className="text-xs font-bold text-purple-600 block mb-2">Adicione estas categorias:</span>
                                                <div className="flex flex-wrap gap-2">
                                                    {auditResult.categories.recommendedAdditions.map((cat, i) => (
                                                        <span key={i} className="px-3 py-1 bg-white border border-purple-200 rounded-full text-xs font-bold text-purple-700 shadow-sm">
                                                            + {cat}
                                                        </span>
                                                    ))}
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};
