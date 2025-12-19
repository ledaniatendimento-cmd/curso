import React from 'react';
import { ViewState } from '../types';

interface SidebarProps {
    currentView: ViewState;
    onChangeView: (view: ViewState) => void;
    className?: string;
}

export const Sidebar: React.FC<SidebarProps> = ({ currentView, onChangeView, className = '' }) => {
    const getButtonClass = (view: ViewState) => {
        const baseClass = "w-full text-left px-4 py-3 rounded-lg flex items-center gap-3 transition-all";
        if (currentView === view) {
            return `${baseClass} bg-blue-600 text-white shadow-lg shadow-blue-900/50`;
        }
        return `${baseClass} text-slate-300 hover:bg-slate-800 hover:text-white`;
    };

    return (
        <aside className={`w-64 bg-slate-900 text-white flex-col flex shadow-xl z-20 h-full ${className}`}>
            <div className="p-6 border-b border-slate-700 flex items-center gap-3">
                <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center">
                    <i className="fa-solid fa-location-dot text-white"></i>
                </div>
                <span className="font-bold text-xl tracking-tight">GBP Check</span>
            </div>

            <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 mt-4">Principal</div>
                <button onClick={() => onChangeView('dashboard')} className={getButtonClass('dashboard')}>
                    <i className="fa-solid fa-chart-line w-5"></i> Dashboard
                </button>
                <button onClick={() => onChangeView('audit')} className={getButtonClass('audit')}>
                    <i className="fa-solid fa-magnifying-glass w-5"></i> Pré-Análise (Audit)
                </button>
                <button onClick={() => onChangeView('reviews')} className={getButtonClass('reviews')}>
                    <i className="fa-solid fa-star w-5"></i> Gestão de Reviews
                </button>
                <button onClick={() => onChangeView('competitors')} className={getButtonClass('competitors')}>
                    <i className="fa-solid fa-map w-5"></i> Concorrentes
                </button>

                <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-2 mt-6">Ferramentas</div>
                <button className="w-full text-left px-4 py-2 rounded-lg flex items-center gap-3 text-slate-400 hover:text-white text-sm">
                    <i className="fa-regular fa-file-pdf w-5"></i> Relatórios PDF
                </button>
                <button className="w-full text-left px-4 py-2 rounded-lg flex items-center gap-3 text-slate-400 hover:text-white text-sm">
                    <i className="fa-solid fa-qrcode w-5"></i> Review Cards
                </button>
            </nav>

            <div className="p-4 border-t border-slate-800 bg-slate-900">
                <div className="flex items-center gap-3 mb-4">
                    <img src="https://ui-avatars.com/api/?name=Admin+User&background=3b82f6&color=fff" alt="User" className="w-10 h-10 rounded-full border-2 border-slate-700" />
                    <div>
                        <div className="text-sm font-medium">Admin User</div>
                        <div className="text-xs text-slate-400">Plano Agency Pro</div>
                    </div>
                </div>
                <a href="https://ledaniassessoria.com.br" target="_blank" rel="noreferrer" className="text-xs text-slate-500 hover:text-yellow-500 transition-colors duration-300 uppercase tracking-widest font-semibold block mt-2 text-center">
                    Feito Com 💙 por Ledaní Assessoria
                </a>
            </div>
        </aside>
    );
};