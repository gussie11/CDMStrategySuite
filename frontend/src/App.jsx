import React, { useState, useEffect } from 'react';
import axios from 'axios';
import {
    Layout,
    Shield,
    Map as MapIcon,
    TrendingUp,
    Search,
    Building2,
    Briefcase,
    Loader2,
    Zap,
    Target,
    ChevronRight,
    CheckCircle2
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

// Component Imports
import StrategyForm from './components/StrategyForm';
import ResultView from './components/ResultView';
import CrushResults from './components/CrushResults';

const API_BASE_URL = '/api';

function App() {
    // Shared State
    const [activeTool, setActiveTool] = useState('cdm'); // 'cdm' or 'crush'
    const [product, setProduct] = useState("");
    const [target, setTarget] = useState(""); // Shared for Industry/Customer
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Results State
    const [cdmResult, setCdmResult] = useState(null);
    const [crushResult, setCrushResult] = useState(null);
    const [lastCdmData, setLastCdmData] = useState(null);
    const [lastCrushData, setLastCrushData] = useState(null);

    // CDM Scope/View Selection (Lifted for real-time filtering)
    const [cdmScopeCategory, setCdmScopeCategory] = useState("1. Strategic Overview");
    const [cdmSpecificView, setCdmSpecificView] = useState("Full Map (0-9)");

    const handleGenerateCdm = async (formData) => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.post(`${API_BASE_URL}/generate/cdm`, formData);
            setCdmResult(response.data);
            setLastCdmData({ product: formData.product, industry: formData.industry });
            // Sync global state
            setProduct(formData.product);
            setTarget(formData.industry);
        } catch (err) {
            setError(err.response?.data?.detail || "Error generating CDM Map.");
        } finally {
            setLoading(false);
        }
    };

    const handleGenerateCrush = async (formData) => {
        setLoading(true);
        setError(null);
        try {
            const response = await axios.post(`${API_BASE_URL}/generate/crush`, formData);
            setCrushResult(response.data);
            setLastCrushData({ product: formData.product, target_customer: formData.target_customer });
            // Sync global state
            setProduct(formData.product);
            setTarget(formData.target_customer);
        } catch (err) {
            setError(err.response?.data?.detail || "Error generating CRUSH Analysis.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="app-wrapper">
            {/* Unified Header */}
            <header className="glass-header">
                <div className="container" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                        <div style={{
                            background: 'var(--accent-primary)',
                            padding: '0.75rem',
                            borderRadius: '12px',
                            boxShadow: '0 0 15px var(--accent-glow)'
                        }}>
                            <Layout size={28} color="white" />
                        </div>
                        <div>
                            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.5px' }}>
                                CDM <span style={{ color: 'var(--accent-primary)' }}>Strategy Suite</span>
                            </h1>
                            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', fontWeight: 500 }}>
                                Strategic Sales & Adoption Toolkit
                            </p>
                        </div>
                    </div>

                    <nav className="nav-tabs" style={{ marginBottom: 0 }}>
                        <button
                            className={`nav-tab ${activeTool === 'cdm' ? 'active' : ''}`}
                            onClick={() => setActiveTool('cdm')}
                        >
                            <MapIcon size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                            CDM Strategy Map
                        </button>
                        <button
                            className={`nav-tab ${activeTool === 'crush' ? 'active' : ''}`}
                            onClick={() => setActiveTool('crush')}
                        >
                            <Shield size={18} style={{ marginRight: '8px', verticalAlign: 'middle' }} />
                            CRUSH Predictor
                        </button>
                    </nav>
                </div>
            </header>

            <main className="container" style={{ marginTop: '3rem' }}>
                <div className="tool-content">
                    <AnimatePresence mode="wait">
                        {activeTool === 'cdm' ? (
                            <motion.div
                                key="cdm-tool"
                                initial={{ opacity: 0, x: -20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                            >
                                <section className="glass-card">
                                    <StrategyForm
                                        onGenerate={handleGenerateCdm}
                                        isLoading={loading}
                                        initialProduct={product}
                                        initialTarget={target}
                                        scopeCategory={cdmScopeCategory}
                                        setScopeCategory={setCdmScopeCategory}
                                        specificView={cdmSpecificView}
                                        setSpecificView={setCdmSpecificView}
                                    />
                                    {error && activeTool === 'cdm' && <div className="error-box">{error}</div>}
                                </section>

                                {cdmResult && (
                                    <div style={{ marginTop: '3rem' }}>
                                        <ResultView
                                            markdownContent={cdmResult.markdown_content}
                                            cleanedTableData={cdmResult.cleaned_table_data}
                                            productName={lastCdmData.product}
                                            specificView={cdmSpecificView}
                                        />
                                    </div>
                                )}
                            </motion.div>
                        ) : (
                            <motion.div
                                key="crush-tool"
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: -20 }}
                            >
                                <section className="glass-card">
                                    <CrushForm
                                        onGenerate={handleGenerateCrush}
                                        isLoading={loading}
                                        initialProduct={product}
                                        initialTarget={target}
                                    />
                                    {error && activeTool === 'crush' && <div className="error-box">{error}</div>}
                                </section>

                                {crushResult && (
                                    <div style={{ marginTop: '3rem' }}>
                                        <CrushResults
                                            result={crushResult}
                                            product={lastCrushData.product}
                                            targetCustomer={lastCrushData.target_customer}
                                        />
                                    </div>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </main>

            <footer className="container" style={{ marginTop: '5rem', paddingBottom: '3rem', textAlign: 'center', opacity: 0.6 }}>
                <p>© 2026 CDM Strategy Suite • Empowering Enterprise Strategy</p>
            </footer>

            <style>{`
                .error-box {
                    margin-top: 1.5rem;
                    padding: 1rem;
                    background: rgba(239, 68, 68, 0.1);
                    border: 1px solid var(--error-color);
                    border-radius: 8px;
                    color: var(--error-color);
                    font-weight: 600;
                }
            `}</style>
        </div>
    );
}

// Internal Helper for simplified CRUSH form in suite
function CrushForm({ onGenerate, isLoading, initialProduct, initialTarget }) {
    const [product, setProduct] = useState(initialProduct || "");
    const [targetCustomer, setTargetCustomer] = useState(initialTarget || "");
    const [businessArea, setBusinessArea] = useState("General");

    useEffect(() => {
        if (initialProduct) setProduct(initialProduct);
        if (initialTarget) setTargetCustomer(initialTarget);
    }, [initialProduct, initialTarget]);

    const handleSubmit = (e) => {
        e.preventDefault();
        onGenerate({ product, target_customer: targetCustomer, business_area: businessArea });
    };

    return (
        <form onSubmit={handleSubmit}>
            <div style={{ textAlign: 'center', marginBottom: '2.5rem' }}>
                <h2 style={{ fontSize: '1.8rem', marginBottom: '0.5rem' }}>Predict Adoption Success</h2>
                <p style={{ color: 'var(--text-secondary)' }}>Evaluate the organizational compatibility and value perception.</p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '2rem' }}>
                <div className="input-group">
                    <label className="label-text">Product or Service</label>
                    <input
                        className="input-field"
                        value={product}
                        onChange={(e) => setProduct(e.target.value)}
                        placeholder="e.g., Enterprise CRM"
                        required
                    />
                </div>
                <div className="input-group">
                    <label className="label-text">Target Customer / Industry</label>
                    <input
                        className="input-field"
                        value={targetCustomer}
                        onChange={(e) => setTargetCustomer(e.target.value)}
                        placeholder="e.g., Global Retail Bank"
                        required
                    />
                </div>
            </div>

            <div className="input-group" style={{ marginTop: '1.5rem' }}>
                <label className="label-text">Business Function / Area</label>
                <select className="input-field" value={businessArea} onChange={(e) => setBusinessArea(e.target.value)}>
                    <option value="General">General / Full Organization</option>
                    <option value="Sales">Sales & Marketing</option>
                    <option value="Ops">Operations & Delivery</option>
                    <option value="IT">IT & Infrastructure</option>
                    <option value="Finance">Finance & Procurement</option>
                </select>
            </div>

            <div style={{ marginTop: '2.5rem', display: 'flex', justifyContent: 'center' }}>
                <button type="submit" disabled={isLoading} className="btn-primary" style={{ width: '100%', maxWidth: '400px' }}>
                    {isLoading ? <Loader2 size={20} className="spin" /> : <><Shield size={20} /> Generate CRUSH Prediction</>}
                </button>
            </div>
        </form>
    );
}

export default App;
