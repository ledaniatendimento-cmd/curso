import React, { createContext, useContext, useState, useEffect } from 'react';
import { AuditResult } from '../types';

interface AuditContextType {
    audits: AuditResult[];
    activeAudit: AuditResult | null;
    setActiveAudit: (audit: AuditResult | null) => void;
    addAudit: (audit: AuditResult) => void;
    deleteAudit: (id: string) => void;
}

const AuditContext = createContext<AuditContextType | undefined>(undefined);

const STORAGE_KEY = 'gbp_audit_history_v1';

export const AuditProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [audits, setAudits] = useState<AuditResult[]>([]);
    const [activeAudit, setActiveAudit] = useState<AuditResult | null>(null);

    // Load from storage on mount
    useEffect(() => {
        try {
            const stored = localStorage.getItem(STORAGE_KEY);
            if (stored) {
                setAudits(JSON.parse(stored));
            }
        } catch (error) {
            console.error("Failed to load audit history:", error);
        }
    }, []);

    // Save to storage whenever audits change
    useEffect(() => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(audits));
    }, [audits]);

    const addAudit = (audit: AuditResult) => {
        setAudits(prev => {
            // Check if already exists by ID or some unique prop to prevent dupes if needed
            // For now, just prepend
            return [audit, ...prev];
        });
        setActiveAudit(audit);
    };

    const deleteAudit = (id: string) => {
        setAudits(prev => prev.filter(a => a.id !== id));
        if (activeAudit?.id === id) {
            setActiveAudit(null);
        }
    };

    return (
        <AuditContext.Provider value={{ audits, activeAudit, setActiveAudit, addAudit, deleteAudit }}>
            {children}
        </AuditContext.Provider>
    );
};

export const useAudit = () => {
    const context = useContext(AuditContext);
    if (context === undefined) {
        throw new Error('useAudit must be used within an AuditProvider');
    }
    return context;
};
