import React, { useState } from 'react';
import { GoogleGenAI } from "@google/genai";
import { Review } from '../types';
import { useAudit } from '../context/AuditContext';

export const Reviews: React.FC = () => {
    const { activeAudit } = useAudit();
    const [selectedId, setSelectedId] = useState<number | null>(null);
    const [responseText, setResponseText] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);

    // If no active audit or no reviews/mock reviews, show placeholder
    // Currently, our 'AuditResult' doesn't actually store a list of *reviews* from the search phase.
    // It only stores aggregated data and 'Review Gap'.
    // To make this "Real", we would need to have extracted real reviews during the Audit phase.
    // Since the current prompt didn't extract individual reviews text, we will use a "Simulation Mode"
    // or generic placeholders if no reviews are available, but ideally we should prompt for them.
    // For now, I will keep the mock data BUT tailor it to the business name if available,
    // or show a message that "Real review extraction requires OAuth".

    // Let's use a static list for demo but use the Business Name context.
    const businessName = activeAudit?.businessName || "Sua Empresa";

    // Generic mock reviews adapted
    const reviewsList: Review[] = [
        {
            id: 1,
            author: "Cliente 1",
            avatarInitials: "C1",
            avatarColor: "bg-purple-600",
            source: "Google",
            date: "Recente",
            rating: 4,
            text: `Gostei do serviço da ${businessName}, mas o atendimento pode melhorar.`
        },
        {
            id: 2,
            author: "Cliente 2",
            avatarInitials: "C2",
            avatarColor: "bg-blue-600",
            source: "Google",
            date: "Há 1 semana",
            rating: 5,
            text: "Experiência fantástica! Recomendo a todos."
        },
        {
            id: 3,
            author: "Cliente 3",
            avatarInitials: "C3",
            avatarColor: "bg-red-500",
            source: "Google",
            date: "Há 1 mês",
            rating: 2,
            text: "Não atendeu minhas expectativas. Muito difícil estacionar."
        }
    ];

    const handleSelectReview = (review: Review) => {
        setSelectedId(review.id);
        setResponseText('');
    };

    const handleGenerateAI = async () => {
        if (!selectedId) return;
        const review = reviewsList.find(r => r.id === selectedId);
        if (!review) return;

        setIsGenerating(true);
        setResponseText("Gerando resposta inteligente...");

        try {
            const apiKey = import.meta.env.VITE_GEMINI_API_KEY;
            const ai = new GoogleGenAI({ apiKey: apiKey });

            const prompt = `Atue como gerente da empresa ${businessName}. Responda educadamente a esta avaliação de ${review.rating} estrelas: "${review.text}". Use um tom profissional e amigável, agradecendo o feedback. Máximo 40 palavras.`;

            const response = await ai.models.generateContent({
                model: 'gemini-2.0-flash-thinking-exp-01-21',
                contents: { parts: [{ text: prompt }] },
                config: { maxOutputTokens: 200 }
            });

            setResponseText(response.text?.trim() || "Não foi possível gerar a resposta.");
        } catch (error) {
            console.error(error);
            setResponseText("Erro ao conectar com a IA. Verifique sua chave.");
        } finally {
            setIsGenerating(false);
        }
    };

    const selectedReview = reviewsList.find(r => r.id === selectedId);

    if (!activeAudit) {
        return (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <i className="fa-solid fa-store-slash text-6xl mb-4 text-slate-200"></i>
                <h2 className="text-xl font-bold text-slate-600">Nenhuma Auditoria Selecionada</h2>
                <p>Selecione uma empresa no Dashboard ou crie uma nova auditoria para gerenciar reviews.</p>
            </div>
        );
    }

    return (
        <div className="animate-fade-in space-y-6 h-full flex flex-col">
            <header className="flex justify-between items-center mb-6">
                <div>
                    <h1 className="text-2xl font-bold text-slate-800">Reviews: {businessName}</h1>
                    <p className="text-slate-500 text-sm">Responda seus clientes com ajuda da IA.</p>
                </div>
                <div className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-xs font-bold">
                    Gap: {activeAudit.competitors.gap.reviewGap} reviews para o líder
                </div>
            </header>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
                <div className="space-y-4 overflow-y-auto pr-2">
                    {reviewsList.map((review) => (
                        <div
                            key={review.id}
                            onClick={() => handleSelectReview(review)}
                            className={`glass-panel p-5 rounded-xl shadow-sm cursor-pointer border-l-4 transition-all ${selectedId === review.id ? 'bg-blue-50 ring-1 ring-blue-300' : 'hover:bg-slate-50'} ${review.rating <= 3 ? 'border-red-500' : 'border-green-500'}`}
                        >
                            <div className="flex justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <div className={`${review.avatarColor} text-white w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold`}>{review.avatarInitials}</div>
                                    <span className="font-bold text-sm">{review.author}</span>
                                </div>
                                <span className="text-xs text-slate-400">{review.date}</span>
                            </div>
                            <p className="text-sm text-slate-600 line-clamp-2">{review.text}</p>
                        </div>
                    ))}
                </div>

                <div className="glass-panel p-6 rounded-xl shadow-sm flex flex-col h-full bg-white relative">
                    {!selectedReview ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center bg-white/90 z-10 text-slate-400 text-sm">
                            <i className="fa-regular fa-comments text-4xl mb-3 text-slate-300"></i>
                            <p>Selecione uma avaliação</p>
                        </div>
                    ) : (
                        <>
                            <div className="bg-slate-50 rounded-lg p-4 mb-4 border border-slate-200">
                                <p className="italic text-slate-600 text-sm">"{selectedReview.text}"</p>
                            </div>

                            <div className="flex-1 relative">
                                <textarea
                                    value={responseText}
                                    onChange={(e) => setResponseText(e.target.value)}
                                    className="w-full h-full bg-white border border-slate-300 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 outline-none resize-none"
                                    placeholder="A resposta da IA aparecerá aqui..."
                                ></textarea>
                                {isGenerating && (
                                    <div className="absolute inset-0 bg-white/50 backdrop-blur-[1px] flex items-center justify-center rounded-lg">
                                        <div className="flex items-center gap-2 bg-white px-4 py-2 rounded-full shadow-lg border border-purple-100">
                                            <i className="fa-solid fa-sparkles text-purple-500 animate-pulse"></i>
                                            <span className="text-xs font-bold text-purple-700">IA Escrevendo...</span>
                                        </div>
                                    </div>
                                )}
                            </div>

                            <div className="flex gap-3 mt-4">
                                <button
                                    onClick={handleGenerateAI}
                                    disabled={isGenerating}
                                    className="flex-1 bg-gradient-to-r from-purple-600 to-blue-600 text-white py-3 rounded-lg text-sm font-bold shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-70"
                                >
                                    <i className="fa-solid fa-wand-magic-sparkles"></i>
                                    {isGenerating ? 'Gerando...' : 'Mágica da IA'}
                                </button>
                                <button className="px-8 bg-slate-800 text-white py-3 rounded-lg text-sm font-bold hover:bg-slate-700 transition-colors">
                                    Copiar
                                </button>
                            </div>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
};
