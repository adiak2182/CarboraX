import React from 'react';
import { ImpactQualityScore } from '../types';

interface ImpactLabelProps {
    score: ImpactQualityScore;
}

export const ImpactLabel: React.FC<ImpactLabelProps> = ({ score }) => {
    const getBarColor = (val: number) => {
        if (val >= 90) return 'bg-carbora-green-500'; // Changed from emerald to carbora-green
        if (val >= 70) return 'bg-amber-500'; 
        return 'bg-rose-500';
    };

    return (
        <div className="trading-card p-6 font-sans relative"> {/* Applied trading-card */}
            <div className="border-b border-charcoal-700 pb-4 mb-6">
                <h3 className="text-xl font-bold text-stone-100 uppercase tracking-tight leading-none mb-1">Impact Quality Score</h3>
                <p className="text-xs font-semibold text-stone-400 uppercase tracking-wider">CarboraX Scientific Audit</p>
            </div>
            
            <div className="flex justify-between items-baseline border-b-2 border-charcoal-700 pb-4 mb-6">
                <span className="font-bold text-stone-100 uppercase tracking-wider text-sm">Overall Score</span>
                <span className="text-5xl font-bold text-stone-100 tracking-tighter">{score.total}<span className="text-lg align-top text-stone-400 font-bold ml-1">%</span></span>
            </div>

            <div className="space-y-4">
                <ScoreRow label="Permanence" value={score.permanence} getBarColor={getBarColor} />
                <ScoreRow label="Additionality" value={score.additionality} getBarColor={getBarColor} />
                <ScoreRow label="Leakage Defense" value={score.leakage} getBarColor={getBarColor} />
                <div className="h-px bg-charcoal-700 my-4"></div>
                <ScoreRow label="Verification" value={score.verification} getBarColor={getBarColor} />
                <ScoreRow label="Governance" value={score.governance} getBarColor={getBarColor} />
            </div>

            <div className="border-t border-charcoal-700 mt-6 pt-4">
                <p className="text-[10px] font-medium text-stone-400 leading-relaxed">
                    * Scores are derived from registry data, methodology analysis, and third-party audits. Updated weekly.
                </p>
            </div>
        </div>
    );
};

const ScoreRow = ({ label, value, getBarColor }: any) => (
    <div className="flex items-center gap-4 group">
        <div className="flex-1 font-bold text-stone-100 text-xs uppercase tracking-wider group-hover:text-stone-50 transition-colors">
            {label}
        </div>
        <div className="flex-[2] h-3 bg-charcoal-600 rounded-full overflow-hidden shadow-inner border border-charcoal-700/50">
            <div className={`h-full ${getBarColor(value)} transition-all duration-1000 ease-out`} style={{ width: `${value}%` }} role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100} aria-label={`${label} score`}></div>
        </div>
        <div className="w-12 text-right font-bold font-mono text-stone-100 text-sm">{value}</div>
    </div>
);