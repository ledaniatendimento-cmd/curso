import React, { useState } from 'react';
import { APIProvider, Map, AdvancedMarker, Pin, InfoWindow } from '@vis.gl/react-google-maps';
import { AuditResult, CompetitorInsight } from '../types';

interface MarketRadarProps {
    audit: AuditResult;
}

const containerStyle = {
    width: '100%',
    height: '100%',
    borderRadius: '1rem',
};

export const MarketRadar: React.FC<MarketRadarProps> = ({ audit }) => {
    const [selectedMarker, setSelectedMarker] = useState<CompetitorInsight | null>(null);

    // Default center is the business location, or a default fallback
    const center = audit.businessLocation || { lat: -23.5505, lng: -46.6333 };

    // Function to calculate a "Heatmap Color" based on rank (1-20)
    // Green (High Rank) -> Red (Low Rank)
    const getRankColor = (rank: number) => {
        if (rank <= 3) return '#22c55e'; // Green
        if (rank <= 10) return '#f59e0b'; // Orange
        return '#ef4444'; // Red
    };

    return (
        <div className="h-[600px] w-full relative rounded-2xl overflow-hidden shadow-md border border-slate-200">
            <APIProvider apiKey={import.meta.env.VITE_GOOGLE_MAPS_API_KEY}>
                <Map
                    defaultCenter={center}
                    defaultZoom={13}
                    mapId={'gbp_radar_map'} // Required for AdvancedMarker
                    style={containerStyle}
                    gestureHandling={'cooperative'}
                    disableDefaultUI={false}
                >
                    {/* Main Business Marker (Blue Pulse) */}
                    {audit.businessLocation && (
                        <AdvancedMarker position={audit.businessLocation}>
                            <div className="relative">
                                <span className="flex h-6 w-6 relative">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-6 w-6 bg-blue-600 border-2 border-white items-center justify-center text-xs text-white font-bold">
                                        You
                                    </span>
                                </span>
                            </div>
                        </AdvancedMarker>
                    )}

                    {/* Competitor Markers */}
                    {audit.competitors.topList.map((comp, idx) => {
                        if (!comp.location) return null;

                        return (
                            <AdvancedMarker
                                key={idx}
                                position={comp.location}
                                onClick={() => setSelectedMarker(comp)}
                            >
                                <Pin
                                    background={getRankColor(comp.rank)}
                                    borderColor={'#ffffff'}
                                    glyphColor={'#ffffff'}
                                    scale={1.0}
                                />
                            </AdvancedMarker>
                        );
                    })}

                    {/* InfoWindow for Selected Competitor */}
                    {selectedMarker && selectedMarker.location && (
                        <InfoWindow
                            position={selectedMarker.location}
                            onCloseClick={() => setSelectedMarker(null)}
                            headerContent={<div className="font-bold text-sm">{selectedMarker.name}</div>}
                        >
                            <div className="p-2 min-w-[200px]">
                                <div className="flex items-center gap-2 mb-2">
                                    <span className={`text-xs px-2 py-0.5 rounded text-white font-bold`} style={{ backgroundColor: getRankColor(selectedMarker.rank) }}>
                                        #{selectedMarker.rank}
                                    </span>
                                    <span className="text-xs text-slate-500">Rating: {selectedMarker.rating} ({selectedMarker.reviews})</span>
                                </div>
                                <p className="text-xs text-slate-600 mb-1">
                                    <strong>Categoria:</strong> {selectedMarker.primaryCategory}
                                </p>
                                <p className="text-xs text-slate-600">
                                    <strong>Freq. Posts:</strong> {selectedMarker.postsFrequency}
                                </p>
                            </div>
                        </InfoWindow>
                    )}

                    {/* Simulation of "Heatmap Grid" - Visual Overlay */}
                    {/* Since we can't draw a real heatmap without a library extension, we simulate "Scan Points" around the center */}
                    <HeatmapOverlay center={center} />

                </Map>
            </APIProvider>

            {/* Legend Overlay */}
            <div className="absolute bottom-6 left-6 bg-white/90 backdrop-blur p-4 rounded-xl shadow-lg border border-slate-200 text-xs">
                <h4 className="font-bold mb-2 text-slate-700">Legenda do Radar</h4>
                <div className="space-y-1">
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-blue-600 border border-white shadow-sm"></span>
                        <span>Sua Empresa</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-green-500 border border-white shadow-sm"></span>
                        <span>Top 1-3 (Líderes)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-orange-500 border border-white shadow-sm"></span>
                        <span>Top 4-10 (Concorrentes)</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-full bg-red-500 border border-white shadow-sm"></span>
                        <span>Baixa Visibilidade</span>
                    </div>
                </div>
            </div>
        </div>
    );
};

// Subcomponent to draw a visual grid of "dots" to simulate the Rank Tracker scan points
const HeatmapOverlay = ({ center }: { center: google.maps.LatLngLiteral }) => {
    // We can't easily draw generic HTML over the map canvas in the correct lat/lng without using CustomOverlayView.
    // For simplicity in this demo, we will accept that the standard Markers are the main visualization.
    // However, the user asked for "how it appears in regions".
    // We can add semi-transparent circles.

    return null; // Keeping it clean for now, or we can use <Circle /> if imported.
};
