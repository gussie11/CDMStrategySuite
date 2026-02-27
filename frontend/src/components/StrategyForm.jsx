import React, { useState, useEffect, useRef } from 'react';
import { Target, Users, Layers, Zap, CheckCircle2, HelpCircle, Map, Search, Building2, Briefcase, Loader2 } from 'lucide-react';
import LifecycleMap from './LifecycleMap';
import definitions from '../definitions.json';
import axios from 'axios';
import '../entity_search.css';

const API_BASE_URL = '/api';

const SCOPE_OPTIONS = definitions.cdm.scope_options;

const PROMPT_KEYS = {
    "Full Map (0-9)": "full",
    "First Order (0-3)": "phase_1",
    "Order to Use (3-4)": "phase_2",
    "Use & Assess (4 & 6)": "phase_3",
    "Renew / Expand (7-9)": "phase_4",
    "Aware-Source (0-1)": "detail_0_1",
    "Source-Select (1-2)": "detail_1_2",
    "Select-Order (2-3)": "detail_2_3",
    "Order-Use (3-4)": "detail_3_4",
    "Order-Assess (4-6)": "detail_4_6",
    "Assess-Renew (6-7)": "detail_6_7",
    "Assess-Add (6-8)": "detail_6_8",
    "Assess-Expand (6-9)": "detail_6_9"
};

function StrategyForm({
    onGenerate,
    isLoading,
    initialProduct,
    initialTarget,
    scopeCategory,
    setScopeCategory,
    specificView,
    setSpecificView
}) {
    const [product, setProduct] = useState(initialProduct || "");
    const [industry, setIndustry] = useState(initialTarget || "");
    const [showAiQ, setShowAiQ] = useState(true);
    const [showCustomerThinking, setShowCustomerThinking] = useState(true);
    const [showSalesQuestion, setShowSalesQuestion] = useState(true);
    const [touched, setTouched] = useState({});

    // Step Logic
    const [currentStep, setCurrentStep] = useState(initialTarget ? 2 : 1);
    const [selectedEntity, setSelectedEntity] = useState(null);

    // Sync with shared state
    useEffect(() => {
        if (initialProduct !== undefined) setProduct(initialProduct);
        if (initialTarget !== undefined) {
            setIndustry(initialTarget);
            if (initialTarget) setCurrentStep(2);
        }
    }, [initialProduct, initialTarget]);

    // Search State
    const [entityResults, setEntityResults] = useState([]);
    const [isSearchingEntity, setIsSearchingEntity] = useState(false);
    const [showEntityResults, setShowEntityResults] = useState(false);

    // Debounce search
    useEffect(() => {
        const timer = setTimeout(() => {
            if (industry.length > 2 && showEntityResults) {
                handleEntitySearch(industry);
            }
        }, 800);
        return () => clearTimeout(timer);
    }, [industry]);

    const handleEntitySearch = async (query) => {
        setIsSearchingEntity(true);
        try {
            const res = await axios.post(`${API_BASE_URL}/search_entity`, { query });
            setEntityResults(res.data.matches || []);
        } catch (err) {
            console.error("Search failed", err);
        } finally {
            setIsSearchingEntity(false);
        }
    };

    const selectEntity = (match) => {
        setIndustry(match.name);
        setSelectedEntity(match); // Store full object for confirmation
        setEntityResults([]);
        setShowEntityResults(false);
        setCurrentStep(2); // Automatically advance
    };

    const handleBack = () => {
        setCurrentStep(1);
        setEntityResults([]); // Clear results on back
    };

    // Update specific view when category changes
    const handleScopeCategoryChange = (val) => {
        setScopeCategory(val);
        setSpecificView(SCOPE_OPTIONS[val][0]);
    };

    const handleSubmit = (e) => {
        if (e) e.preventDefault();

        const newTouched = { product: true, industry: true, scope: true };
        setTouched(newTouched);

        if (product && industry) {
            onGenerate({
                product,
                industry,
                rubie_pov: [], // Always fetch all
                scope_key: PROMPT_KEYS[specificView],
                show_ai_q: showAiQ,
                show_customer_thinking: showCustomerThinking,
                show_sales_question: showSalesQuestion
            });
        }
    };

    const isInvalid = (field) => {
        const values = { product, industry };
        return touched[field] && !values[field]?.trim();
    };

    return (
        <form onSubmit={handleSubmit}>


            {/* STEP 1: Entity Search & Selection */}
            {currentStep === 1 && (
                <div style={{ padding: '2rem 1rem', textAlign: 'center' }}>
                    <h2 style={{ marginBottom: '1.5rem', fontSize: '1.75rem' }}>Let's start mapping.</h2>
                    <p style={{ color: 'var(--text-secondary)', marginBottom: '2rem' }}>
                        Who is the target customer or industry for this decision map?
                    </p>

                    <div style={{ maxWidth: '600px', margin: '0 auto', textAlign: 'left' }}>
                        <div className="input-group entity-search-container">
                            <div style={{ position: 'relative' }}>
                                <input
                                    type="text"
                                    className="input-field"
                                    placeholder="Type Company (e.g. Oracle) or Industry (e.g. SaaS)"
                                    value={industry}
                                    onChange={(e) => {
                                        setIndustry(e.target.value);
                                        setShowEntityResults(true);
                                    }}
                                    autoComplete="off"
                                    autoFocus
                                    style={{ padding: '1rem', fontSize: '1.1rem', paddingRight: '40px' }}
                                />
                                <div style={{ position: 'absolute', right: '15px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)' }}>
                                    {isSearchingEntity ? <Loader2 className="spin" size={24} /> : <Search size={24} />}
                                </div>
                            </div>

                            {/* Search Results Cards */}
                            {showEntityResults && entityResults.length > 0 && (
                                <div className="entity-results-list" style={{ gridTemplateColumns: '1fr' }}>
                                    {entityResults.map((match, idx) => (
                                        <div
                                            key={idx}
                                            className="entity-card"
                                            onClick={() => selectEntity(match)}
                                            style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}
                                        >
                                            <div style={{ background: 'rgba(255,255,255,0.1)', padding: '10px', borderRadius: '50%' }}>
                                                {match.type === 'Company' ? <Briefcase size={20} /> : <Building2 size={20} />}
                                            </div>
                                            <div>
                                                <h4 style={{ fontSize: '1.1rem', marginBottom: '0.2rem' }}>{match.name}</h4>
                                                <p className="entity-desc">{match.description}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {/* STEP 2: Configuration */}
            {currentStep === 2 && (
                <div className="animate-fade-in" style={{ padding: '0 1rem' }}>

                    {/* Confirmation Header */}
                    <div style={{
                        background: 'rgba(255, 111, 97, 0.05)',
                        border: '1px solid var(--accent-glow)',
                        borderRadius: '16px',
                        padding: '1.25rem 1.5rem',
                        marginBottom: '3rem',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        boxShadow: '0 4px 20px rgba(0,0,0,0.2)'
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                            <div style={{
                                background: 'linear-gradient(135deg, var(--accent-primary) 0%, var(--accent-hover) 100%)',
                                padding: '10px',
                                borderRadius: '12px',
                                color: 'white',
                                boxShadow: '0 4px 10px var(--accent-glow)'
                            }}>
                                <CheckCircle2 size={24} />
                            </div>
                            <div>
                                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', fontWeight: 700, marginBottom: '2px' }}>
                                    Selected Target
                                </div>
                                <div style={{ fontSize: '1.4rem', fontWeight: 800, color: 'var(--text-primary)' }}>
                                    {selectedEntity ? selectedEntity.name : industry}
                                </div>
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={handleBack}
                            style={{
                                background: 'transparent',
                                border: '1px solid var(--border-color)',
                                color: 'var(--text-secondary)',
                                padding: '0.6rem 1.25rem',
                                borderRadius: '10px',
                                cursor: 'pointer',
                                fontWeight: 600,
                                transition: 'all 0.2s ease'
                            }}
                        >
                            Change
                        </button>
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem' }}>
                        {/* 1. Product Context */}
                        <div>
                            <h3 className="section-title">
                                <Target size={18} />
                                1. Product Context
                            </h3>
                            <div className="input-group">
                                <label className="label-text">Product, Solution, or Service *</label>
                                <input
                                    type="text"
                                    className="input-field"
                                    placeholder="e.g., Enterprise CRM Platform or Cloud Infrastructure"
                                    value={product}
                                    onChange={(e) => setProduct(e.target.value)}
                                    onBlur={() => setTouched(p => ({ ...p, product: true }))}
                                    style={{
                                        padding: '1rem',
                                        fontSize: '1rem',
                                        ...(isInvalid('product') ? { borderColor: 'var(--error-color)', boxShadow: '0 0 0 2px rgba(239, 68, 68, 0.2)' } : {})
                                    }}
                                />
                                {isInvalid('product') && (
                                    <div style={{ color: 'var(--error-color)', fontSize: '0.8rem', marginTop: '0.5rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
                                        <Zap size={12} fill="currentColor" /> Required field
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Visual Lifecycle Link */}
                        <div>
                            <h3 className="section-title">
                                <Map size={18} />
                                2. Decision Lifecycle Map
                            </h3>
                            <div style={{ marginTop: '1.5rem' }}>
                                <LifecycleMap currentView={specificView} />
                            </div>
                        </div>

                        {/* Scope Selection */}
                        <div>
                            <h3 className="section-title">
                                <Layers size={18} />
                                3. Scope & Configuration
                            </h3>

                            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '2rem', marginTop: '1.5rem' }}>
                                <div className="input-group" style={{ marginBottom: 0 }}>
                                    <label className="label-text">Scope Level</label>
                                    <select
                                        className="input-field"
                                        value={scopeCategory}
                                        onChange={(e) => handleScopeCategoryChange(e.target.value)}
                                        style={{ padding: '1rem' }}
                                    >
                                        {Object.keys(SCOPE_OPTIONS).map(cat => <option key={cat} value={cat}>{cat}</option>)}
                                    </select>
                                </div>

                                <div className="input-group" style={{ marginBottom: 0 }}>
                                    <label className="label-text">Specific View</label>
                                    <select className="input-field" value={specificView} onChange={(e) => setSpecificView(e.target.value)} style={{ padding: '1rem' }}>
                                        {SCOPE_OPTIONS[scopeCategory].map(view => <option key={view} value={view}>{view}</option>)}
                                    </select>
                                </div>

                                <div className="input-group" style={{ marginBottom: 0, display: 'flex', flexDirection: 'column', gap: '0.75rem', justifyContent: 'center' }}>
                                    <label className="label-text" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', margin: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={showAiQ}
                                            onChange={(e) => setShowAiQ(e.target.checked)}
                                            style={{ width: '1.2rem', height: '1.2rem', marginRight: '1rem', accentColor: 'var(--accent-primary)' }}
                                        />
                                        Include AI Questions
                                    </label>
                                    <label className="label-text" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', margin: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={showCustomerThinking}
                                            onChange={(e) => setShowCustomerThinking(e.target.checked)}
                                            style={{ width: '1.2rem', height: '1.2rem', marginRight: '1rem', accentColor: 'var(--accent-primary)' }}
                                        />
                                        Include Customer Thinking
                                    </label>
                                    <label className="label-text" style={{ cursor: 'pointer', display: 'flex', alignItems: 'center', margin: 0 }}>
                                        <input
                                            type="checkbox"
                                            checked={showSalesQuestion}
                                            onChange={(e) => setShowSalesQuestion(e.target.checked)}
                                            style={{ width: '1.2rem', height: '1.2rem', marginRight: '1rem', accentColor: 'var(--accent-primary)' }}
                                        />
                                        Include Sales Questions
                                    </label>
                                </div>
                            </div>
                        </div>
                    </div>

                    <div style={{ marginTop: '4rem', textAlign: 'center', borderTop: '1px solid var(--border-color)', paddingTop: '3rem' }}>
                        <button
                            type="submit"
                            disabled={isLoading}
                            className="btn-primary"
                            style={{
                                width: '100%',
                                maxWidth: '450px',
                                padding: '1.25rem',
                                borderRadius: '14px'
                            }}
                        >
                            {isLoading ? (
                                <><Loader2 className="spin" size={20} /> Generating Strategy...</>
                            ) : (
                                <><Zap size={20} fill="currentColor" /> Generate Decision Strategy</>
                            )}
                        </button>
                    </div>
                </div>
            )}
        </form >


    );
}

export default StrategyForm;
