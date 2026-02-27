import React, { useMemo } from 'react';
import lifecycleMapImg from '../assets/lifecycle_map.png';
import definitions from '../definitions.json';

// Core Definitions from JSON
export const NODE_POSITIONS = definitions.cdm.node_positions;
export const VIEW_MAPPING = definitions.cdm.view_mapping;

const LifecycleMap = ({ currentView }) => {
    const activeNodes = useMemo(() => {
        return VIEW_MAPPING[currentView] || [];
    }, [currentView]);

    return (
        <div style={{
            position: 'relative',
            width: '100%',
            maxWidth: '900px',
            margin: '0 auto',
            background: 'var(--bg-primary)',
            borderRadius: '20px',
            padding: '10px',
            boxShadow: 'inset 0 0 40px rgba(0,0,0,0.5)'
        }}>
            <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden' }}>
                <img
                    src={lifecycleMapImg}
                    alt="Customer Decision Lifecycle Map"
                    style={{
                        width: '100%',
                        height: 'auto',
                        display: 'block',
                        opacity: 0.85,
                        filter: 'contrast(1.1) brightness(0.9)'
                    }}
                />

                {/* Overlay Container */}
                <div style={{
                    position: 'absolute',
                    top: 0,
                    left: 0,
                    width: '100%',
                    height: '100%',
                    pointerEvents: 'none'
                }}>
                    {Object.entries(NODE_POSITIONS).map(([nodeId, pos]) => {
                        const isActive = activeNodes.includes(parseInt(nodeId));
                        return (
                            <div
                                key={nodeId}
                                style={{
                                    position: 'absolute',
                                    left: pos.left,
                                    top: pos.top,
                                    width: '8%',
                                    aspectRatio: '1 / 1',
                                    transform: 'translate(-50%, -50%)',
                                    borderRadius: '50%',
                                    // Professional glow effect
                                    background: isActive
                                        ? 'radial-gradient(circle, rgba(255, 111, 97, 0.4) 0%, rgba(255, 111, 97, 0) 70%)'
                                        : 'transparent',
                                    border: isActive ? '2px solid var(--accent-primary)' : 'none',
                                    boxShadow: isActive
                                        ? '0 0 20px var(--accent-glow), inset 0 0 10px var(--accent-glow)'
                                        : 'none',
                                    transition: 'all 0.4s cubic-bezier(0.4, 0, 0.2, 1)',
                                    opacity: isActive ? 1 : 0,
                                    zIndex: 10
                                }}
                            >
                                {isActive && (
                                    <div style={{
                                        position: 'absolute',
                                        width: '100%',
                                        height: '100%',
                                        borderRadius: '50%',
                                        animation: 'pulse 2s infinite',
                                        background: 'var(--accent-glow)'
                                    }} />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>

            <style>{`
                @keyframes pulse {
                    0% { transform: scale(1); opacity: 0.4; }
                    50% { transform: scale(1.4); opacity: 0; }
                    100% { transform: scale(1); opacity: 0.4; }
                }
            `}</style>
        </div>
    );
};

export default LifecycleMap;
