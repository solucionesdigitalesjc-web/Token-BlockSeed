/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShieldCheck, 
  Zap, 
  Cpu, 
  Globe, 
  Lock, 
  TrendingUp, 
  Users, 
  ChevronRight, 
  ExternalLink, 
  Wallet,
  CheckCircle2,
  AlertCircle,
  Clock,
  BarChart3,
  Layers,
  HelpCircle,
  ArrowRightLeft,
  ChevronDown,
  ChevronUp,
  Loader2,
  Sprout
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { ethers } from 'ethers';

declare global {
  interface Window {
    ethereum?: any;
  }
}

// RECIPIENT_ADDRESS: The wallet or contract that will receive the investments.
// IMPORTANT: Update this address with your real project wallet.
const RECIPIENT_ADDRESS = "0x2e4aFBbDc9dcE79192e3d7be763745D649d2247C";

export default function App() {
  const [isWalletConnected, setIsWalletConnected] = useState(false);
  const [account, setAccount] = useState<string | null>(null);
  const [isConnecting, setIsConnecting] = useState(false);
  const [activeFaq, setActiveFaq] = useState<number | null>(null);
  const [investmentAmount, setInvestmentAmount] = useState("0.0016");
  const [bnbPrice, setBnbPrice] = useState<number | null>(null);
  const [isInvesting, setIsInvesting] = useState(false);
  const [txStatus, setTxStatus] = useState<{ type: 'success' | 'error' | null, message: string }>({ type: null, message: "" });

  // Check for existing connection on mount
  useEffect(() => {
    const checkConnection = async () => {
      if (typeof window.ethereum !== 'undefined') {
        try {
          const accounts = await window.ethereum.request({ method: 'eth_accounts' });
          if (accounts && accounts.length > 0) {
            setAccount(accounts[0]);
            setIsWalletConnected(true);
          }
        } catch (e) {
          console.error("Error checking initial connection:", e);
        }
      }
    };
    checkConnection();
  }, []);

  // Simple Countdown Timer Logic
  const [timeLeft, setTimeLeft] = useState({ days: 4, hours: 12, minutes: 30, seconds: 45 });

  useEffect(() => {
    // Fetch BNB Price
    const fetchPrice = async () => {
      try {
        const res = await fetch('https://min-api.cryptocompare.com/data/price?fsym=BNB&tsyms=USD');
        const data = await res.json();
        if (data.USD) {
          setBnbPrice(parseFloat(data.USD));
        }
      } catch (e) {
        console.error("Error fetching BNB price", e);
        setBnbPrice(600); // Fallback estimate
      }
    };
    fetchPrice();
    const priceInterval = setInterval(fetchPrice, 30000);

    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev.seconds > 0) return { ...prev, seconds: prev.seconds - 1 };
        if (prev.minutes > 0) return { ...prev, minutes: prev.minutes - 1, seconds: 59 };
        if (prev.hours > 0) return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        if (prev.days > 0) return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const connectWallet = useCallback(async () => {
    if (typeof window.ethereum !== 'undefined') {
      try {
        setIsConnecting(true);
        setTxStatus({ type: null, message: "" });
        
        // Use a timeout to prevent infinite spinning if the request hangs
        const connectionTimeout = setTimeout(() => {
          setIsConnecting(prev => {
            if (prev) {
              setTxStatus({ type: 'error', message: "La conexión está tardando demasiado. Por favor, abre tu wallet manualmente." });
              return false;
            }
            return prev;
          });
        }, 30000);

        // Request accounts using the most direct method
        const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
        
        clearTimeout(connectionTimeout);

        if (accounts && accounts.length > 0) {
          setAccount(accounts[0]);
          setIsWalletConnected(true);
          setTxStatus({ type: 'success', message: "Wallet conectada correctamente." });
          
          // Clear success message after a few seconds
          setTimeout(() => setTxStatus({ type: null, message: "" }), 3000);
        } else {
          throw new Error("No se encontraron cuentas.");
        }
      } catch (error: any) {
        console.error("Connection error:", error);
        let errorMsg = "Error al conectar la wallet.";
        if (error.code === 4001) {
          errorMsg = "Conexión rechazada por el usuario.";
        } else if (error.code === -32002) {
          errorMsg = "Ya hay una solicitud de conexión pendiente en tu wallet.";
        }
        setTxStatus({ type: 'error', message: errorMsg });
      } finally {
        setIsConnecting(false);
      }
    } else {
      setTxStatus({ type: 'error', message: "Por favor instala MetaMask o una wallet compatible." });
    }
  }, []);

  const disconnectWallet = () => {
    setAccount(null);
    setIsWalletConnected(false);
    setTxStatus({ type: 'success', message: "Wallet desconectada." });
    setTimeout(() => setTxStatus({ type: null, message: "" }), 3000);
  };

  const handleInvest = async () => {
    if (!isWalletConnected) {
      await connectWallet();
      return;
    }

    const amount = parseFloat(investmentAmount);
    const minBnb = 0.0016;

    if (!investmentAmount || amount < 0.001599) {
      setTxStatus({ 
        type: 'error', 
        message: `Mínimo de inversión es 0.0016 BNB.` 
      });
      return;
    }

    try {
      setIsInvesting(true);
      setTxStatus({ type: null, message: "" });
      
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();
      
      const tx = await signer.sendTransaction({
        to: RECIPIENT_ADDRESS,
        value: ethers.parseEther(investmentAmount)
      });

      setTxStatus({ type: 'success', message: `Transacción enviada: ${tx.hash.slice(0, 10)}...` });
      
      // Wait for confirmation
      await tx.wait();
      setTxStatus({ type: 'success', message: "Inversión confirmada con éxito. ¡Bienvenido Seeder!" });
    } catch (error: any) {
      console.error("Investment error:", error);
      if (error.code === 'ACTION_REJECTED') {
        setTxStatus({ type: 'error', message: "Transacción rechazada por el usuario." });
      } else {
        setTxStatus({ type: 'error', message: "Error al procesar la inversión. Verifica tu saldo." });
      }
    } finally {
      setIsInvesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-[#00FF00] selection:text-black">
      {/* Navigation */}
      <nav className="fixed top-0 w-full z-50 bg-[#050505]/80 backdrop-blur-md border-b border-white/5">
        <div className="max-w-7xl mx-auto px-6 h-20 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-10 h-10 bg-[#00FF00] rounded-lg flex items-center justify-center">
              <Sprout className="text-black w-6 h-6" />
            </div>
            <span className="text-xl font-bold tracking-tighter uppercase italic">BlockSeed</span>
          </div>
          <div className="hidden lg:flex items-center gap-6 text-[10px] font-bold text-gray-400 uppercase tracking-widest">
            <a href="#propuesta" className="hover:text-[#00FF00] transition-colors">Propuesta</a>
            <a href="#comparativa" className="hover:text-[#00FF00] transition-colors">Comparativa</a>
            <a href="#tokenomics" className="hover:text-[#00FF00] transition-colors">Tokenomics</a>
            <a href="#roadmap" className="hover:text-[#00FF00] transition-colors">Roadmap</a>
            <a href="#faq" className="hover:text-[#00FF00] transition-colors">FAQ</a>
          </div>
          <div className="flex items-center gap-4">
            {account && (
              <button 
                onClick={disconnectWallet}
                className="hidden md:block text-[10px] font-bold text-gray-500 uppercase tracking-widest hover:text-red-500 transition-colors"
              >
                Desconectar
              </button>
            )}
            <button 
              onClick={isWalletConnected ? undefined : connectWallet}
              disabled={isConnecting}
              className={`px-6 py-2.5 rounded-full text-xs font-bold uppercase tracking-widest transition-all duration-300 flex items-center gap-2 disabled:opacity-50 ${
                isWalletConnected 
                  ? "bg-[#00FF00]/10 border border-[#00FF00]/30 text-[#00FF00]" 
                  : "bg-transparent border border-[#00FF00] text-[#00FF00] hover:bg-[#00FF00] hover:text-black"
              }`}
            >
              {isConnecting ? (
                <Loader2 className="animate-spin" size={16} />
              ) : (
                <Wallet size={16} />
              )}
              {account ? `${account.slice(0, 6)}...${account.slice(-4)}` : "Conectar Wallet"}
            </button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-40 pb-20 px-6 overflow-hidden">
        {/* Background Accents */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-full pointer-events-none">
          <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-[#00FF00]/10 blur-[120px] rounded-full" />
          <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-[#00FF00]/5 blur-[120px] rounded-full" />
        </div>

        <div className="max-w-5xl mx-auto relative z-10 text-center">
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <span className="inline-block px-4 py-1.5 rounded-full border border-[#00FF00]/30 bg-[#00FF00]/10 text-[#00FF00] text-[10px] font-bold uppercase tracking-[0.2em] mb-8">
              Oportunidad Exclusiva: Fase Semilla
            </span>
            <h1 className="text-5xl md:text-8xl font-black tracking-tighter leading-[0.9] mb-8 uppercase italic">
              Conviértete en <span className="text-[#00FF00]">Fundador Tecnológico</span> de la Minería Next-Gen
            </h1>
            
            {/* Countdown Timer */}
            <div className="flex justify-center gap-4 mb-12">
              {[
                { label: 'Días', value: timeLeft.days },
                { label: 'Horas', value: timeLeft.hours },
                { label: 'Mins', value: timeLeft.minutes },
                { label: 'Segs', value: timeLeft.seconds }
              ].map((item, i) => (
                <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-3 min-w-[70px] md:min-w-[90px]">
                  <div className="text-2xl md:text-4xl font-black text-[#00FF00] leading-none mb-1">{String(item.value).padStart(2, '0')}</div>
                  <div className="text-[8px] md:text-[10px] uppercase tracking-widest text-gray-500 font-bold">{item.label}</div>
                </div>
              ))}
            </div>

            <p className="text-lg md:text-xl text-gray-400 max-w-3xl mx-auto mb-12 font-light leading-relaxed">
              No estamos buscando inversores pasivos. Estamos forjando la infraestructura de <span className="text-white font-medium">BlockSeed</span>: la plataforma definitiva de inversión y minería en la nube con ejecución algorítmica.
            </p>
            
            <div className="flex flex-col items-center gap-8">
              <div className="bg-white/5 border border-white/10 p-6 rounded-2xl w-full max-w-md">
                <div className="flex justify-between items-center mb-4">
                  <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">Monto de Inversión (BNB)</span>
                  <div className="text-right">
                    <div className="text-[#00FF00] font-bold text-xs">Mín: 0.0016 BNB</div>
                    {bnbPrice && investmentAmount && (
                      <div className="text-[8px] text-gray-500 uppercase font-bold tracking-widest">
                        ≈ ${(parseFloat(investmentAmount) * bnbPrice).toFixed(2)} USD
                      </div>
                    )}
                  </div>
                </div>
                <div className="flex gap-2 mb-6">
                  <input 
                    type="number" 
                    step="0.0001"
                    value={investmentAmount}
                    onChange={(e) => setInvestmentAmount(e.target.value)}
                    placeholder="0.0016"
                    className="flex-1 bg-black border border-white/10 rounded-xl px-4 py-3 text-white focus:outline-none focus:border-[#00FF00] transition-colors"
                  />
                  <button 
                    onClick={handleInvest}
                    disabled={isInvesting}
                    className="px-8 py-3 bg-[#00FF00] text-black font-black uppercase tracking-widest rounded-xl hover:scale-105 transition-transform duration-300 flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(0,255,0,0.2)] disabled:opacity-50"
                  >
                    {isInvesting ? <Loader2 className="animate-spin" size={20} /> : <ChevronRight size={20} />}
                    Invertir
                  </button>
                </div>

                {txStatus.type && (
                  <div className={`p-3 rounded-lg text-[10px] font-bold uppercase tracking-widest flex items-center gap-2 ${txStatus.type === 'success' ? 'bg-[#00FF00]/10 text-[#00FF00]' : 'bg-red-500/10 text-red-500'}`}>
                    {txStatus.type === 'success' ? <CheckCircle2 size={14} /> : <AlertCircle size={14} />}
                    {txStatus.message}
                  </div>
                )}
              </div>

              {/* Progress Bar */}
              <div className="w-full max-w-md">
                <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-gray-500 mb-2">
                  <span>Progreso de Recaudación</span>
                  <span className="text-[#00FF00]">65% Completado</span>
                </div>
                <div className="h-3 bg-white/5 rounded-full overflow-hidden border border-white/10">
                  <motion.div 
                    initial={{ width: 0 }}
                    animate={{ width: '65%' }}
                    transition={{ duration: 1.5, ease: "easeOut" }}
                    className="h-full bg-gradient-to-r from-[#00FF00]/50 to-[#00FF00] shadow-[0_0_15px_rgba(0,255,0,0.5)]"
                  />
                </div>
                <div className="mt-2 text-[10px] text-gray-600 font-medium">
                  1,300 BNB recaudados de 2,000 BNB (Soft Cap alcanzado)
                </div>
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Value Prop Section */}
      <section id="propuesta" className="py-24 px-6 bg-white/[0.02] border-y border-white/5">
        <div className="max-w-4xl mx-auto">
          <div className="text-center">
            <h2 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic mb-8">
              ¿Por qué ser un <span className="text-[#00FF00]">Seeder</span>?
            </h2>
            <p className="text-gray-400 text-lg mb-12 leading-relaxed max-w-2xl mx-auto">
              Ser un Seeder en BlockSeed trasciende la simple inversión. Es adquirir un estatus de privilegio dentro de un ecosistema diseñado para la sostenibilidad financiera a largo plazo.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
              {[
                { title: "Participación Preferencial", desc: "Acceso prioritario a los pools de minería de mayor rendimiento antes que el público general." },
                { title: "Comisiones Ultra-Bajas", desc: "Estructura de fees reducida permanentemente para todos los fundadores tecnológicos." },
                { title: "Voz en la Gobernanza", desc: "Poder de voto real sobre las actualizaciones del protocolo y la selección de activos de minería." }
              ].map((item, i) => (
                <div key={i} className="p-6 bg-white/[0.03] border border-white/5 rounded-2xl">
                  <div className="w-10 h-10 rounded-full border border-[#00FF00] flex items-center justify-center mb-4">
                    <CheckCircle2 className="text-[#00FF00] w-6 h-6" />
                  </div>
                  <h4 className="text-white font-bold uppercase tracking-tight mb-2">{item.title}</h4>
                  <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Comparison Section */}
      <section id="comparativa" className="py-24 px-6">
        <div className="max-w-5xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black tracking-tighter uppercase italic mb-4">BlockSeed vs. Minería Tradicional</h2>
            <p className="text-gray-400">La evolución tecnológica de la extracción de activos digitales.</p>
          </div>
          
          <div className="overflow-x-auto">
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-b border-white/10">
                  <th className="py-6 px-4 text-left text-[10px] uppercase tracking-widest text-gray-500">Característica</th>
                  <th className="py-6 px-4 text-center text-[10px] uppercase tracking-widest text-gray-500">Minería Tradicional</th>
                  <th className="py-6 px-4 text-center text-[10px] uppercase tracking-widest text-[#00FF00]">BlockSeed Protocol</th>
                </tr>
              </thead>
              <tbody>
                {[
                  { feature: "Barrera de Entrada", trad: "Alta (Hardware Caro)", block: "Baja (Cloud-Based)" },
                  { feature: "Consumo Energético", trad: "Masivo e Ineficiente", block: "Optimizado Algorítmicamente" },
                  { feature: "Mantenimiento", trad: "Manual y Costoso", block: "100% Automatizado" },
                  { feature: "Gobernanza", trad: "Centralizada", block: "Descentralizada (DAO)" },
                  { feature: "Riesgo de Capital", trad: "Depreciación de Hardware", block: "Blindado (Soft Cap 1:1)" }
                ].map((row, i) => (
                  <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                    <td className="py-6 px-4 text-sm font-bold text-gray-300">{row.feature}</td>
                    <td className="py-6 px-4 text-center text-sm text-gray-500">{row.trad}</td>
                    <td className="py-6 px-4 text-center text-sm text-[#00FF00] font-bold">{row.block}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Tokenomics Section */}
      <section id="tokenomics" className="py-24 px-6 bg-white/[0.02] border-y border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-20 items-center">
            <div className="order-2 lg:order-1">
              <div className="grid grid-cols-2 gap-4">
                {[
                  { label: "Venta Pública", value: "40%", color: "bg-[#00FF00]" },
                  { label: "Recompensas Minería", value: "20%", color: "bg-[#00FF00]/70" },
                  { label: "Desarrollo", value: "15%", color: "bg-[#00FF00]/50" },
                  { label: "Liquidez", value: "15%", color: "bg-[#00FF00]/30" },
                  { label: "Equipo (Bloqueado)", value: "10%", color: "bg-[#00FF00]/10" }
                ].map((item, i) => (
                  <div key={i} className="p-6 bg-black border border-white/5 rounded-2xl">
                    <div className={`w-2 h-2 rounded-full ${item.color} mb-4 shadow-[0_0_10px_rgba(0,255,0,0.5)]`} />
                    <div className="text-2xl font-black text-white mb-1">{item.value}</div>
                    <div className="text-[10px] uppercase tracking-widest text-gray-500 font-bold">{item.label}</div>
                  </div>
                ))}
              </div>
            </div>
            <div className="order-1 lg:order-2">
              <h2 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic mb-8">
                Economía del <span className="text-[#00FF00]">Token</span>
              </h2>
              <p className="text-gray-400 text-lg mb-8 leading-relaxed">
                Diseñamos un modelo deflacionario con utilidad real. El token BlockSeed no es solo una moneda, es la llave de acceso a la infraestructura de minería.
              </p>
              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                  <Zap className="text-[#00FF00]" size={20} />
                  <span className="text-sm font-bold uppercase tracking-tight">Mecanismo de Quema Algorítmica</span>
                </div>
                <div className="flex items-center gap-4 p-4 bg-white/5 rounded-xl border border-white/10">
                  <Lock className="text-[#00FF00]" size={20} />
                  <span className="text-sm font-bold uppercase tracking-tight">Vesting de Equipo por 24 Meses</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Roadmap Section */}
      <section id="roadmap" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic">Hoja de Ruta</h2>
            <p className="text-gray-500 mt-4 uppercase tracking-[0.3em] text-xs font-bold">Visión Tecnológica 2026-2027</p>
          </div>
          
          <div className="relative">
            {/* Vertical Line */}
            <div className="absolute left-1/2 -translate-x-1/2 top-0 bottom-0 w-px bg-gradient-to-b from-[#00FF00] to-transparent hidden md:block" />
            
            <div className="space-y-20">
              {[
                { q: "Q2 2026", title: "Fase Semilla & Auditoría", desc: "Lanzamiento de la recaudación inicial y auditoría de Smart Contracts por firmas líderes.", side: "left" },
                { q: "Q3 2026", title: "Beta de Plataforma", desc: "Acceso exclusivo para Seeders a la interfaz de minería en la nube y dashboard de gobernanza.", side: "right" },
                { q: "Q4 2026", title: "Lanzamiento Mainnet", desc: "Despliegue total del protocolo y listado en exchanges descentralizados (DEX).", side: "left" },
                { q: "Q1 2027", title: "Expansión Global", desc: "Integración de nuevos activos de minería y escalabilidad de infraestructura a nivel mundial.", side: "right" }
              ].map((item, i) => (
                <div key={i} className={`flex flex-col md:flex-row items-center gap-8 ${item.side === 'right' ? 'md:flex-row-reverse' : ''}`}>
                  <div className="flex-1 text-center md:text-right w-full">
                    {item.side === 'left' && (
                      <div className="md:pr-12">
                        <div className="text-[#00FF00] font-black text-2xl mb-2 italic">{item.q}</div>
                        <h4 className="text-white font-bold uppercase tracking-tight mb-2">{item.title}</h4>
                        <p className="text-gray-500 text-sm">{item.desc}</p>
                      </div>
                    )}
                  </div>
                  
                  <div className="relative z-10 w-12 h-12 rounded-full bg-black border-2 border-[#00FF00] flex items-center justify-center shadow-[0_0_15px_rgba(0,255,0,0.5)]">
                    <div className="w-4 h-4 rounded-full bg-[#00FF00] animate-pulse" />
                  </div>
                  
                  <div className="flex-1 text-center md:text-left w-full">
                    {item.side === 'right' && (
                      <div className="md:pl-12">
                        <div className="text-[#00FF00] font-black text-2xl mb-2 italic">{item.q}</div>
                        <h4 className="text-white font-bold uppercase tracking-tight mb-2">{item.title}</h4>
                        <p className="text-gray-500 text-sm">{item.desc}</p>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Investment Flow */}
      <section className="py-24 px-6">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black tracking-tighter uppercase italic mb-4">Flujo de Inversión Web3</h2>
            <p className="text-gray-400">Integración fluida y segura con las billeteras líderes del mercado.</p>
          </div>

          <div className="bg-[#0A0A0A] border border-white/10 rounded-3xl p-8 md:p-12">
            <div className="flex flex-wrap justify-center gap-12 mb-12">
              <div className="flex items-center gap-3 group cursor-pointer">
                <span className="font-bold tracking-tight text-gray-300 group-hover:text-[#00FF00] transition-colors text-xl">MetaMask</span>
              </div>
              <div className="flex items-center gap-3 group cursor-pointer">
                <span className="font-bold tracking-tight text-gray-300 group-hover:text-[#00FF00] transition-colors text-xl">Trust Wallet</span>
              </div>
            </div>

            <div className="space-y-8">
              <div className="p-6 bg-white/[0.03] rounded-2xl border border-white/5">
                <p className="text-gray-300 leading-relaxed mb-6">
                  Participar en BlockSeed es un proceso <span className="text-[#00FF00] font-bold">100% automatizado</span> mediante Smart Contracts. La seguridad de tu capital es nuestra prioridad absoluta, utilizando la red Binance Smart Chain para ejecuciones instantáneas.
                </p>
                <div className="space-y-4 text-sm">
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded bg-[#00FF00]/20 text-[#00FF00] flex items-center justify-center font-bold text-xs">1</div>
                    <p className="text-gray-400">Asegúrate de tener <span className="text-white font-medium">BNB</span> en tu wallet (Red <span className="text-white font-medium">BEP20</span>).</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded bg-[#00FF00]/20 text-[#00FF00] flex items-center justify-center font-bold text-xs">2</div>
                    <p className="text-gray-400">Conecta tu wallet y aprueba la transacción de contribución.</p>
                  </div>
                  <div className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded bg-[#00FF00]/20 text-[#00FF00] flex items-center justify-center font-bold text-xs">3</div>
                    <p className="text-gray-400">El envío se procesa directamente a la bóveda central mediante contrato inteligente.</p>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* Institutional Security (Objection Handling) */}
      <section id="seguridad" className="py-24 px-6 bg-[#00FF00]/5">
        <div className="max-w-7xl mx-auto">
          <div className="bg-[#050505] border border-[#00FF00]/20 rounded-[40px] p-8 md:p-20 relative overflow-hidden">
            <div className="absolute top-0 right-0 p-10 opacity-10">
              <ShieldCheck size={200} className="text-[#00FF00]" />
            </div>
            
            <div className="relative z-10 max-w-3xl">
              <h2 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic mb-8">
                Seguridad de <span className="text-[#00FF00]">Grado Institucional</span>
              </h2>
              <div className="space-y-8">
                <div>
                  <h3 className="text-xl font-bold text-white mb-4 flex items-center gap-2">
                    <Lock className="text-[#00FF00]" size={24} /> Protocolo de Protección 'Soft Cap'
                  </h3>
                  <p className="text-gray-400 leading-relaxed">
                    Entendemos el mercado. Por eso, hemos implementado una <span className="text-white font-medium">garantía inquebrantable</span>: Si no se alcanza la meta mínima de financiamiento, el sistema garantiza automáticamente la distribución de <span className="text-[#00FF00] font-bold">tokens de gobernanza</span> en una proporción <span className="text-white font-bold">1:1</span> con tu inversión.
                  </p>
                </div>
                <div className="p-6 bg-[#00FF00]/10 border border-[#00FF00]/20 rounded-2xl">
                  <p className="text-[#00FF00] font-medium italic">
                    "En BlockSeed, el inversor nunca pierde su lugar. Ganas participación y estatus de Stakeholder pase lo que pase. Tu capital está blindado por ejecución algorítmica."
                  </p>
                </div>
                <div className="flex items-center gap-6 pt-4">
                  <div className="flex -space-x-3">
                    {[1,2,3,4].map(i => (
                      <div key={i} className="w-10 h-10 rounded-full border-2 border-[#050505] bg-gray-800 overflow-hidden">
                        <img src={`https://picsum.photos/seed/user${i}/100/100`} alt="User" referrerPolicy="no-referrer" />
                      </div>
                    ))}
                  </div>
                  <div className="text-sm text-gray-500 font-medium">
                    +500 Fundadores ya han asegurado su posición
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>


      {/* FAQ Section */}
      <section id="faq" className="py-24 px-6">
        <div className="max-w-3xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-4xl font-black tracking-tighter uppercase italic mb-4">Preguntas Frecuentes</h2>
            <p className="text-gray-400">Resolvemos tus dudas antes de iniciar.</p>
          </div>
          
          <div className="space-y-4">
            {[
              { q: "¿Cómo retiro mis ganancias?", a: "Las ganancias se distribuyen automáticamente a tu wallet conectada mediante Smart Contracts, sin necesidad de retiro manual." },
              { q: "¿Qué pasa si el mercado cae?", a: "Nuestra infraestructura utiliza algoritmos de optimización que cambian automáticamente entre los activos más rentables para mantener la estabilidad." },
              { q: "¿Por qué solo aceptan BNB?", a: "Utilizamos la red Binance Smart Chain (BEP20) por su alta velocidad y comisiones de red extremadamente bajas, maximizando tu inversión." },
              { q: "¿Es seguro conectar mi wallet?", a: "Sí. Nuestra plataforma solo solicita permisos de firma para la transacción específica. Nunca tenemos acceso a tus claves privadas." }
            ].map((item, i) => (
              <div key={i} className="border border-white/5 rounded-2xl overflow-hidden">
                <button 
                  onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                  className="w-full p-6 text-left flex justify-between items-center bg-white/[0.02] hover:bg-white/[0.05] transition-colors"
                >
                  <span className="font-bold text-sm uppercase tracking-tight">{item.q}</span>
                  {activeFaq === i ? <ChevronUp size={20} className="text-[#00FF00]" /> : <ChevronDown size={20} className="text-gray-500" />}
                </button>
                <AnimatePresence>
                  {activeFaq === i && (
                    <motion.div 
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      className="overflow-hidden"
                    >
                      <div className="p-6 text-gray-500 text-sm border-t border-white/5 bg-black">
                        {item.a}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Benefits Structure */}
      <section id="beneficios" className="py-24 px-6">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-6xl font-black tracking-tighter uppercase italic">Estructura de Beneficios</h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {[
              { 
                icon: <Zap className="text-[#00FF00]" size={32} />, 
                title: "Rendimiento", 
                label: "Tokens Nativos", 
                desc: "Distribución algorítmica de tokens BlockSeed basada en tu nivel de contribución inicial." 
              },
              { 
                icon: <Users className="text-[#00FF00]" size={32} />, 
                title: "Privilegio", 
                label: "Founder Status", 
                desc: "Acceso a eventos exclusivos, NFTs de membresía y multiplicadores de minería permanentes." 
              },
              { 
                icon: <Cpu className="text-[#00FF00]" size={32} />, 
                title: "Poder", 
                label: "Gobernanza", 
                desc: "Capacidad de proponer y votar cambios críticos en el protocolo de minería en la nube." 
              }
            ].map((benefit, i) => (
              <div key={i} className="p-10 bg-white/[0.02] border border-white/5 rounded-3xl hover:border-[#00FF00]/30 transition-all duration-500 group">
                <div className="mb-8 group-hover:scale-110 transition-transform duration-500">{benefit.icon}</div>
                <div className="text-[10px] text-[#00FF00] font-bold uppercase tracking-[0.2em] mb-2">{benefit.label}</div>
                <h3 className="text-2xl font-black uppercase italic mb-4">{benefit.title}</h3>
                <p className="text-gray-500 text-sm leading-relaxed">{benefit.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-32 px-6 relative overflow-hidden">
        <div className="absolute inset-0 bg-[#00FF00]/5 pointer-events-none" />
        <div className="max-w-4xl mx-auto text-center relative z-10">
          <h2 className="text-5xl md:text-7xl font-black tracking-tighter uppercase italic mb-8">
            El futuro se construye <span className="text-[#00FF00]">bloque a bloque</span>
          </h2>
          <p className="text-xl text-gray-400 mb-12">
            La Fase Semilla es limitada. Una vez finalizada, el estatus de Fundador Tecnológico no volverá a estar disponible.
          </p>
          <div className="text-[#00FF00] font-black uppercase tracking-[0.2em] text-2xl md:text-3xl italic">
            Asegura tu participación en Fase Semilla
          </div>
          <p className="mt-8 text-xs text-gray-500 uppercase tracking-widest flex items-center justify-center gap-2">
            <AlertCircle size={14} /> Requiere conexión de wallet BEP20
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-12 px-6 border-t border-white/5 bg-[#050505]">
        <div className="max-w-7xl mx-auto flex flex-col md:row items-center justify-between gap-8">
          <div className="flex items-center gap-2">
            <Cpu className="text-[#00FF00] w-5 h-5" />
            <span className="text-sm font-bold tracking-tighter uppercase italic">BlockSeed Protocol</span>
          </div>
          <div className="text-[10px] text-gray-600 uppercase tracking-widest font-medium">
            © 2026 BlockSeed Infrastructure. Sostenibilidad Financiera mediante Ejecución Algorítmica.
          </div>
          <div className="flex gap-6">
            <a href="#" className="text-gray-500 hover:text-white transition-colors"><Globe size={18} /></a>
            <a href="#" className="text-gray-500 hover:text-white transition-colors"><ExternalLink size={18} /></a>
          </div>
        </div>
      </footer>

    </div>
  );
}
