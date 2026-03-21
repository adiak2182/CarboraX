import React, { useState } from 'react';
import { BlockchainCertificate } from '../types';
import { ShieldCheck, X, Share2, CheckCircle, Leaf, QrCode, Lock, Loader2 } from 'lucide-react';
// Fix: Changed '=' to 'from' in the import statement
import { useUser } from '../context/UserContext';

interface CertificateModalProps {
    cert: BlockchainCertificate;
    onClose: () => void;
}

export const CertificateModal: React.FC<CertificateModalProps> = ({ cert, onClose }) => {
    const { retireCertificate } = useUser();
    const [isRetiring, setIsRetiring] = useState(false);

    const handleRetire = () => {
        setIsRetiring(true);
        setTimeout(() => {
            retireCertificate(cert.id, 'Voluntary Offset');
            setIsRetiring(false);
        }, 1500);
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-charcoal-900/70 backdrop-blur-md animate-in fade-in duration-200" role="dialog" aria-modal="true" aria-labelledby="cert-modal-title">
            <div className="bg-charcoal-800 rounded-3xl w-full max-w-lg shadow-2xl overflow-hidden relative border border-charcoal-700">
                {/* Decorative Pattern */}
                <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-carbora-green-400 to-carbora-green-600"></div>
                <div className="absolute -top-10 -right-10 w-32 h-32 bg-carbora-green-500 rounded-full blur-3xl opacity-20"></div>

                <div className="p-8">
                    <div className="flex justify-between items-start mb-6">
                        <div className="flex items-center gap-2 text-carbora-green-600 bg-carbora-green-500/10 px-3 py-1.5 rounded-full border border-carbora-green-500/30">
                            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                            <span className="text-xs font-bold uppercase tracking-wider">Blockchain Verified</span>
                        </div>
                        <button onClick={onClose} className="text-stone-400 hover:text-stone-300" aria-label="Close certificate modal">
                            <X className="w-5 h-5" />
                        </button>
                    </div>

                    <div className="text-center mb-8">
                        <h2 id="cert-modal-title" className="text-2xl font-serif font-bold text-stone-100 mb-1">CarboraX Certificate of Ownership</h2>
                        <p className="text-sm text-stone-400 font-medium">Immutable Record of Carbon Asset Ownership</p> {/* Clarified description */}
                    </div>

                    <div className="bg-charcoal-700 border border-charcoal-600 rounded-2xl p-6 relative overflow-hidden mb-6">
                        {cert.status === 'retired' && (
                            <div className="absolute inset-0 bg-charcoal-700/80 backdrop-blur-[1px] z-10 flex items-center justify-center">
                                <div className="border-4 border-rose-500 rounded-xl p-4 transform -rotate-12">
                                    <span className="text-2xl font-black text-rose-500 uppercase tracking-widest">RETIRED</span>
                                </div>
                            </div>
                        )}
                        
                        <div className="flex justify-between items-center mb-4 pb-4 border-b border-dashed border-charcoal-700">
                            <div>
                                <p className="text-xs text-stone-400 uppercase font-bold">Asset</p>
                                <p className="font-bold text-stone-100">{cert.assetName}</p>
                                <p className="text-xs text-stone-400 font-mono">{cert.ticker} • Vintage {cert.vintage}</p>
                            </div>
                            <div className="text-right">
                                <p className="text-xs text-stone-400 uppercase font-bold">Quantity</p>
                                <p className="font-bold text-2xl text-stone-100">{cert.quantity} <span className="text-sm text-stone-400 font-medium">tCO2e</span></p>
                            </div>
                        </div>

                        <div className="space-y-3 font-mono text-xs">
                            <div className="flex justify-between">
                                <span className="text-stone-400">Owner</span>
                                <span className="text-stone-300 truncate max-w-[150px]" title={cert.owner}>{cert.owner}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-stone-400">Block</span>
                                <span className="text-stone-300">#{cert.blockNumber}</span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-stone-400">Tx Hash</span>
                                <a 
                                    href={`https://etherscan.io/tx/${cert.txHash}`} // Example link
                                    target="_blank" 
                                    rel="noopener noreferrer" 
                                    className="text-carbora-green-500 truncate max-w-[150px] underline cursor-pointer hover:text-carbora-green-400"
                                    title={cert.txHash}
                                >{cert.txHash}</a>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-stone-400">Date Issued</span> {/* Clarified label */}
                                <span className="text-stone-300">{new Date(cert.timestamp).toLocaleDateString()}</span>
                            </div>
                            {cert.status === 'retired' && cert.retirementReason && (
                                <div className="flex justify-between">
                                    <span className="text-stone-400">Retired Reason</span>
                                    <span className="text-rose-400 font-semibold">{cert.retirementReason}</span>
                                </div>
                            )}
                        </div>
                    </div>

                    <div className="flex gap-3">
                        {cert.status === 'active' ? (
                            <button 
                                onClick={handleRetire}
                                disabled={isRetiring}
                                className="flex-1 bg-carbora-green-500 disabled:opacity-50 text-white py-3 rounded-xl font-bold text-sm transition-all shadow-lg flex items-center justify-center gap-2 btn-primary-green"
                                aria-live="polite"
                            >
                                {isRetiring ? (
                                    <>
                                        <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Retiring...
                                    </>
                                ) : (
                                    <>
                                        <Leaf className="w-4 h-4 text-carbora-green-100" aria-hidden="true" /> Retire Credits
                                    </>
                                )}
                            </button>
                        ) : (
                            <div className="flex-1 bg-charcoal-700 text-stone-400 py-3 rounded-xl font-bold text-sm flex items-center justify-center gap-2 cursor-not-allowed">
                                <Lock className="w-4 h-4" aria-hidden="true" /> Permanently Retired
                            </div>
                        )}
                        <button className="px-4 py-3 bg-charcoal-700 border border-charcoal-600 hover:bg-charcoal-600 rounded-xl text-stone-300 transition-colors" aria-label="Generate QR code for certificate">
                            <QrCode className="w-5 h-5" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
};