import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Lock, KeyRound, ArrowRight, ShieldCheck, User, AlertCircle, Eye, EyeOff, ChevronLeft, CheckCircle2, } from 'lucide-react';
import { useStore } from '../../lib/store';
import ValorLogo from '../../components/shared/ValorLogo';
export function Login() {
    const { verifyFirstFactor, verifySecondFactorPin } = useStore();
    const [step, setStep] = useState(1);
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);
    const [pin, setPin] = useState('');
    const [rememberMe, setRememberMe] = useState(true);
    const [error, setError] = useState('');
    const [pendingUser, setPendingUser] = useState(null);
    const handleStep1Submit = (e) => {
        e.preventDefault();
        setError('');
        const matched = verifyFirstFactor(username, password);
        if (matched) {
            setPendingUser(matched);
            setStep(2);
        }
        else {
            setError('Invalid username or password.');
        }
    };
    const handleStep2Submit = (e) => {
        e.preventDefault();
        setError('');
        if (!pendingUser) {
            setStep(1);
            return;
        }
        const pinVerified = verifySecondFactorPin(pendingUser, pin, rememberMe);
        if (!pinVerified) {
            setError('Invalid 4-digit Security PIN.');
        }
    };
    return (<div className="min-h-screen flex items-center justify-center relative overflow-hidden p-4 sm:p-6 font-sans" style={{
            background: 'linear-gradient(160deg, #F7F1E5 0%, #EFE5D3 52%, #E8DAC3 100%)',
        }}>
      {/* Subtle Dot-Grid Texture (No Glows) */}
      <div className="pointer-events-none fixed inset-0 overflow-hidden z-0" aria-hidden="true">
        <div className="absolute inset-0 opacity-[0.35]" style={{
            backgroundImage: 'radial-gradient(rgba(29, 22, 17, 0.065) 1px, transparent 1px)',
            backgroundSize: '26px 26px',
        }}/>
      </div>

      {/* Dual-Pane Glass Container */}
      <div className="w-full max-w-4xl glass-panel rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 relative z-10">
        {/* Left Pane: Editorial Brand & Pillars */}
        <div className="md:col-span-5 bg-[#1D1611] text-[#FAF6ED] p-8 sm:p-9 flex flex-col justify-between gap-8">
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2">
              <span className="text-[#FF2E23] font-editorial italic font-bold text-2xl">V.</span>
              <span className="font-badge uppercase tracking-[0.2em] text-xs font-bold text-white">
                VALOR LEDGER
              </span>
            </div>

            <div className="space-y-2.5">
              <h1 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
                Commercial Operations, Unified.
              </h1>
              <p className="text-xs font-body text-[#FAF6ED]/70 leading-relaxed">
                Pipeline, SMB Radar, and client-only WhatsApp &amp; Email outreach in one workspace.
              </p>
            </div>
          </div>

          <div className="space-y-3 text-xs font-body text-[#FAF6ED]/80 border-t border-white/10 pt-6">
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E23]"/>
              <span>Real-time Pipeline &amp; Ledger sync</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E23]"/>
              <span>Multi-city SMB Discovery Radar</span>
            </div>
            <div className="flex items-center gap-2.5">
              <span className="w-1.5 h-1.5 rounded-full bg-[#FF2E23]"/>
              <span>2-Factor PIN Protected Access</span>
            </div>
          </div>
        </div>

        {/* Right Pane: Sign-In Form */}
        <div className="md:col-span-7 p-7 sm:p-9 flex flex-col justify-center">
          <div className="flex items-center justify-between mb-6">
            <ValorLogo className="scale-90 origin-left"/>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full glass-subtle text-[10px] font-ui font-semibold text-[#5C4E40]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#FF2E23]"/>
              2FA
            </span>
          </div>

          {error && (<div className="mb-4 p-3 rounded-2xl bg-rose-50/90 border border-rose-200 text-rose-800 text-xs font-ui font-medium flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-[#FF2E23]"/>
              <span>{error}</span>
            </div>)}

          <AnimatePresence mode="wait">
            {step === 1 ? (<motion.form key="step1" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} onSubmit={handleStep1Submit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1D1611] font-ui mb-1.5">
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C4E40]"/>
                    <input type="text" value={username} onChange={e => setUsername(e.target.value)} className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-white/80 bg-white/70 text-[#1D1611] text-sm focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 transition-all font-ui font-medium placeholder:text-[#5C4E40]/50" placeholder="admin, swaroop..." required autoFocus/>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1D1611] font-ui mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C4E40]"/>
                    <input type={showPassword ? 'text' : 'password'} value={password} onChange={e => setPassword(e.target.value)} className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-white/80 bg-white/70 text-[#1D1611] text-sm focus:outline-none focus:bg-white focus:border-[#FF2E23]/60 transition-all font-ui font-medium placeholder:text-[#5C4E40]/50" placeholder="Enter password" required/>
                    <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C4E40] hover:text-[#1D1611] p-1">
                      {showPassword ? <EyeOff className="w-4 h-4"/> : <Eye className="w-4 h-4"/>}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between text-xs pt-0.5">
                  <label className="flex items-center gap-2 cursor-pointer font-medium text-[#5C4E40] font-ui">
                    <input type="checkbox" checked={rememberMe} onChange={e => setRememberMe(e.target.checked)} className="w-4 h-4 rounded accent-[#FF2E23] cursor-pointer"/>
                    <span>Stay signed in</span>
                  </label>
                  <span className="text-[#5C4E40] font-ui text-[11px]">Step 1 of 2</span>
                </div>

                <button type="submit" className="w-full py-3 rounded-xl bg-[#FF2E23] hover:bg-[#E02015] text-white font-semibold font-ui text-sm shadow-md shadow-[#FF2E23]/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99]">
                  <span>Continue</span>
                  <ArrowRight className="w-4 h-4"/>
                </button>

                <div className="pt-3 border-t border-[rgba(29,22,17,0.08)] grid grid-cols-2 gap-2 text-xs">
                  <button type="button" onClick={() => {
                setUsername('admin');
                setPassword('admin');
            }} className="p-2.5 rounded-xl glass-subtle hover:bg-white/80 text-left transition-all">
                    <p className="font-semibold text-[#1D1611] font-ui">Superadmin</p>
                    <p className="text-[11px] text-[#5C4E40] font-ui">admin / admin</p>
                  </button>
                  <button type="button" onClick={() => {
                setUsername('swaroop');
                setPassword('valor');
            }} className="p-2.5 rounded-xl glass-subtle hover:bg-white/80 text-left transition-all">
                    <p className="font-semibold text-[#1D1611] font-ui">Sales Rep</p>
                    <p className="text-[11px] text-[#5C4E40] font-ui">swaroop / valor</p>
                  </button>
                </div>
              </motion.form>) : (<motion.form key="step2" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} onSubmit={handleStep2Submit} className="space-y-5">
                <div className="p-3.5 glass-subtle rounded-2xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-xl bg-[#1D1611] text-white flex items-center justify-center font-bold text-sm font-ui">
                      {pendingUser?.avatar || 'U'}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-[#1D1611] font-ui">
                        {pendingUser?.name}
                      </p>
                      <span className="text-[10px] font-semibold text-[#FF2E23] uppercase font-badge tracking-wider">
                        {pendingUser?.role}
                      </span>
                    </div>
                  </div>

                  <button type="button" onClick={() => {
                setStep(1);
                setPin('');
                setError('');
            }} className="text-xs text-[#5C4E40] hover:text-[#1D1611] font-semibold font-ui flex items-center gap-1">
                    <ChevronLeft className="w-3.5 h-3.5"/> Back
                  </button>
                </div>

                <div className="text-center">
                  <label className="block text-xs font-semibold text-[#1D1611] font-ui mb-2">
                    Enter 4-Digit Security PIN
                  </label>
                  <div className="relative max-w-[190px] mx-auto">
                    <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C4E40]"/>
                    <input type="password" maxLength={4} value={pin} onChange={e => setPin(e.target.value)} className="w-full pl-9 pr-3 py-3 rounded-2xl border border-white/85 bg-white/80 text-center font-bold text-xl tracking-widest text-[#1D1611] focus:outline-none focus:bg-white focus:border-[#FF2E23] font-numeric" placeholder="••••" required autoFocus/>
                  </div>
                  <p className="text-[11px] text-[#5C4E40] mt-2 font-body">
                    Default PIN: <strong className="text-[#1D1611] font-numeric">1234</strong>
                  </p>
                </div>

                <button type="submit" className="w-full py-3 rounded-xl bg-[#1D1611] hover:bg-black text-white font-semibold font-ui text-sm flex items-center justify-center gap-2 transition-all active:scale-[0.99]">
                  <CheckCircle2 className="w-4 h-4 text-[#FF2E23]"/>
                  <span>Enter Workspace</span>
                </button>
              </motion.form>)}
          </AnimatePresence>
        </div>
      </div>
    </div>);
}
export default Login;
