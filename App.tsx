import React, { useState } from 'react';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { Audit } from './components/Audit';
import { Reviews } from './components/Reviews';
import { Competitors } from './components/Competitors';
import { ViewState } from './types';
import { AuditProvider, useAudit } from './context/AuditContext';

const AppContent: React.FC = () => {
    const [currentView, setCurrentView] = useState<ViewState>('dashboard');
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const { setActiveAudit } = useAudit();

    // Helper to handle view changes, resetting active audit if going to 'audit' as 'new'
    const handleViewChange = (view: ViewState) => {
        if (view === 'audit') {
            // When explicitly clicking "New Audit" (implied by Sidebar navigation to 'audit'),
            // we might want to clear the active audit or keep it.
            // Usually Sidebar "Audit" means "New Audit" or "Current Audit".
            // For now, let's assume Sidebar->Audit means New Audit.
            setActiveAudit(null);
        }
        setCurrentView(view);
    };

    // Helper specifically for opening a historical audit
    const openHistoryAudit = () => {
        setCurrentView('audit');
    };

    const renderView = () => {
        switch (currentView) {
            case 'dashboard': return <Dashboard onChangeView={setCurrentView} onOpenAudit={openHistoryAudit} />;
            case 'audit': return <Audit />;
            case 'reviews': return <Reviews />;
            case 'competitors': return <Competitors />;
            default: return <Dashboard onChangeView={setCurrentView} onOpenAudit={openHistoryAudit} />;
        }
    };

    return (
        <div className="flex h-screen w-full bg-slate-50 text-slate-800 overflow-hidden font-sans">
            {/* Desktop Sidebar */}
            <div className="hidden md:flex h-full">
                <Sidebar currentView={currentView} onChangeView={handleViewChange} />
            </div>

            {/* Mobile Sidebar Overlay */}
            {isMobileMenuOpen && (
                <div className="fixed inset-0 z-40 md:hidden">
                    <div className="absolute inset-0 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}></div>
                    <div className="absolute left-0 top-0 bottom-0 w-64 bg-slate-900 z-50 animate-fade-in">
                        <Sidebar
                            currentView={currentView}
                            onChangeView={(view) => {
                                handleViewChange(view);
                                setIsMobileMenuOpen(false);
                            }}
                        />
                    </div>
                </div>
            )}

            {/* Main Content */}
            <main className="flex-1 flex flex-col h-screen overflow-hidden relative">
                {/* Mobile Header */}
                <header className="md:hidden bg-slate-900 text-white p-4 flex justify-between items-center z-30 shadow-md">
                    <span className="font-bold text-lg">GBP Check</span>
                    <button onClick={() => setIsMobileMenuOpen(true)} className="p-2">
                        <i className="fa-solid fa-bars"></i>
                    </button>
                </header>

                {/* Dynamic Content Area */}
                <div id="content-area" className="flex-1 overflow-y-auto bg-slate-50 p-4 md:p-8 relative">
                    {renderView()}
                </div>
            </main>
        </div>
    );
};

const App: React.FC = () => {
    return (
        <AuditProvider>
            <AppContent />
        </AuditProvider>
    );
};

export default App;
