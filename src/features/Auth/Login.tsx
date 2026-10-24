import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Lock, 
  KeyRound, 
  ArrowRight, 
  ShieldCheck, 
  User, 
  AlertCircle,
  Eye,
  EyeOff,
  ChevronLeft,
  CheckCircle2
} from 'lucide-react';
import { useStore, type UserAccount } from '../../lib/store';
import ValorLogo from '../../components/shared/ValorLogo';

export function Login() {
  const { verifyFirstFactor, verifySecondFactorPin } = useStore();

  const [step, setStep] = useState<1 | 2>(1);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [pin, setPin] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState('');
  const [pendingUser, setPendingUser] = useState<UserAccount | null>(null);

  const handleStep1Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const matched = verifyFirstFactor(username, password);
    if (matched) {
      setPendingUser(matched);
      setStep(2);
    } else {
      setError('Invalid username or password. Please verify your credentials.');
    }
  };

  const handleStep2Submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!pendingUser) {
      setStep(1);
      return;
    }

    const pinVerified = verifySecondFactorPin(pendingUser, pin, rememberMe);
    if (!pinVerified) {
      setError('Invalid 4-digit Security PIN. Contact Superadmin if forgotten.');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F7F1E5] relative overflow-hidden px-4 py-8 font-sans">
      {/* Background Soft Glow */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#FF2E23]/5 rounded-full blur-3xl pointer-events-none" />

      <div className="w-full max-w-md bg-white rounded-3xl border border-[rgba(29,22,17,0.12)] shadow-xl shadow-[#1D1611]/5 p-7 sm:p-9 relative z-10">
        {/* Header Branding */}
        <div className="flex flex-col items-center justify-center mb-7">
          <ValorLogo className="scale-110 mb-3" />
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F7F1E5] border border-[rgba(29,22,17,0.14)] text-[#1D1611] text-[10px] font-bold font-badge tracking-[0.15em] uppercase">
            <ShieldCheck className="w-3.5 h-3.5 text-[#FF2E23]" /> 2-Factor Protected Workspace
          </div>
        </div>

        {error && (
          <div className="mb-5 p-3 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-[#FF2E23]" />
            <span className="font-ui">{error}</span>
          </div>
        )}

        <AnimatePresence mode="wait">
          {step === 1 ? (
            /* STEP 1: USERNAME & PASSWORD */
            <motion.form
              key="step1"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              onSubmit={handleStep1Submit}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-[#1D1611] font-ui mb-1.5">
                  User ID / Username
                </label>
                <div className="relative">
                  <User className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C4E40]" />
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-[rgba(29,22,17,0.16)] bg-white text-[#1D1611] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF2E23]/20 focus:border-[#FF2E23] transition-all font-ui font-medium placeholder:text-[#5C4E40]/50"
                    placeholder="e.g. admin, swaroop, vijay, nithish"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#1D1611] font-ui mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C4E40]" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl border border-[rgba(29,22,17,0.16)] bg-white text-[#1D1611] text-sm focus:outline-none focus:ring-2 focus:ring-[#FF2E23]/20 focus:border-[#FF2E23] transition-all font-ui font-medium placeholder:text-[#5C4E40]/50"
                    placeholder="Enter your password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#5C4E40] hover:text-[#1D1611] transition-colors p-1"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs pt-1">
                <label className="flex items-center gap-2 cursor-pointer font-medium text-[#5C4E40] font-ui">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-[#FF2E23] border-[rgba(29,22,17,0.2)] focus:ring-[#FF2E23] cursor-pointer accent-[#FF2E23]"
                  />
                  <span>Stay logged in</span>
                </label>
                <span className="text-[#5C4E40] font-ui text-[11px] font-medium">Step 1 of 2</span>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#FF2E23] hover:bg-[#E02015] text-white font-semibold font-ui text-sm shadow-md shadow-[#FF2E23]/20 flex items-center justify-center gap-2 transition-all active:scale-[0.99] mt-2"
              >
                <span>Continue to Security PIN</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              {/* Quick Demo Credentials Pill */}
              <div className="pt-3 border-t border-[rgba(29,22,17,0.08)]">
                <p className="text-[10px] font-bold text-[#5C4E40] uppercase font-badge tracking-[0.15em] mb-2">
                  System User Directory:
                </p>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div 
                    onClick={() => { setUsername('admin'); setPassword('admin'); }}
                    className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[rgba(29,22,17,0.12)] hover:border-[#FF2E23]/50 hover:bg-white cursor-pointer transition-all"
                  >
                    <p className="font-bold text-[#1D1611] font-ui">Superadmin</p>
                    <p className="text-[11px] text-[#5C4E40] font-ui">ID: admin • Pass: admin</p>
                  </div>
                  <div 
                    onClick={() => { setUsername('swaroop'); setPassword('valor'); }}
                    className="p-2.5 rounded-xl bg-[#FAF6ED] border border-[rgba(29,22,17,0.12)] hover:border-[#FF2E23]/50 hover:bg-white cursor-pointer transition-all"
                  >
                    <p className="font-bold text-[#1D1611] font-ui">Sales Rep</p>
                    <p className="text-[11px] text-[#5C4E40] font-ui">ID: swaroop • Pass: valor</p>
                  </div>
                </div>
              </div>
            </motion.form>
          ) : (
            /* STEP 2: SECURITY PIN VERIFICATION */
            <motion.form
              key="step2"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              onSubmit={handleStep2Submit}
              className="space-y-5"
            >
              {/* Authenticated User Badge */}
              <div className="p-3.5 bg-[#FAF6ED] border border-[rgba(29,22,17,0.12)] rounded-2xl flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-[#1D1611] text-white flex items-center justify-center font-bold text-sm shadow-xs font-ui">
                    {pendingUser?.avatar || 'U'}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#1D1611] font-ui leading-snug">{pendingUser?.name}</p>
                    <span className="text-[9px] font-bold text-[#FF2E23] uppercase font-badge tracking-[0.15em] bg-[#FF2E23]/10 px-2 py-0.5 rounded-md border border-[#FF2E23]/20">
                      {pendingUser?.role}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setStep(1);
                    setPin('');
                    setError('');
                  }}
                  className="text-xs text-[#5C4E40] hover:text-[#1D1611] font-semibold font-ui flex items-center gap-1 transition-colors"
                >
                  <ChevronLeft className="w-3.5 h-3.5" /> Back
                </button>
              </div>

              <div className="text-center py-1">
                <label className="block text-xs font-semibold text-[#1D1611] font-ui mb-2">
                  Enter 4-Digit Security PIN
                </label>
                <div className="relative max-w-[200px] mx-auto">
                  <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#5C4E40]" />
                  <input
                    type="password"
                    maxLength={4}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full pl-9 pr-3 py-3 rounded-2xl border-2 border-[#1D1611] bg-white text-center font-bold text-xl tracking-widest text-[#1D1611] focus:outline-none focus:border-[#FF2E23] focus:ring-4 focus:ring-[#FF2E23]/15 font-ui"
                    placeholder="••••"
                    required
                    autoFocus
                  />
                </div>
                <p className="text-xs text-[#5C4E40] mt-2 font-body font-medium">
                  Default PIN for all accounts: <b className="text-[#1D1611]">1234</b>
                </p>
              </div>

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#1D1611] hover:bg-[#FF2E23] text-white font-semibold font-ui text-sm shadow-md shadow-[#1D1611]/15 flex items-center justify-center gap-2 transition-all active:scale-[0.99]"
              >
                <CheckCircle2 className="w-4 h-4 text-[#FF2E23]" />
                <span>Verify & Enter Workspace</span>
              </button>
            </motion.form>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
export default Login;
