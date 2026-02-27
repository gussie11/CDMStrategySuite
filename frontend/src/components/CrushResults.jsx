import React from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { motion } from 'framer-motion';
import definitions from '../definitions.json';

const FactorCard = ({ factor, index }) => {
    const letter = factor.factor?.charAt(0).toUpperCase() || (index + 1);

    return (
        <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1, duration: 0.5 }}
            className="factor-card horizontal"
        >
            <div className="factor-num">{letter}</div>

            <div className="card-left">
                <h3 className="factor-title">{factor.factor}</h3>
            </div>

            <div className="card-right">
                <div className="factor-section">
                    <h4>Context</h4>
                    <p>{factor.description}</p>
                </div>

                <div className="factor-section highlight">
                    <h4>Customer Perspective</h4>
                    <p>{factor.customer_perspective}</p>
                </div>

                <div className="factor-section warning">
                    <h4>CRUSH Point (Future)</h4>
                    <p className="future-point">{factor.future_point}</p>
                </div>
            </div>
        </motion.div>
    );
};

function CrushResults({ result, product, targetCustomer }) {
    if (!result) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="results-wrapper"
        >
            <div className="results-header-main">
                <div className="analysis-badge">ANALYSIS ACTIVE</div>
                <h2>CRUSH Analysis Report</h2>
                <p className="analysis-subtitle">{product} ➔ {targetCustomer}</p>
            </div>

            <div className="intro-summary glass-card">
                <Markdown remarkPlugins={[remarkGfm]}>
                    {result.markdown_content}
                </Markdown>
            </div>

            <div className="factors-grid">
                {result.factors?.map((f, i) => (
                    <FactorCard key={i} factor={f} index={i} />
                ))}
            </div>

            {result.adoption_continuum && (
                <motion.div
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="continuum-card glass-card"
                >
                    <h3>📈 Adoption Continuum Summary</h3>
                    <div className="continuum-content">
                        <Markdown remarkPlugins={[remarkGfm]}>
                            {result.adoption_continuum}
                        </Markdown>
                    </div>
                </motion.div>
            )}

            <div className="analysis-footer">
                <p>{definitions.crush.ai_interpretation}</p>
            </div>
        </motion.div>
    );
}

export default CrushResults;
