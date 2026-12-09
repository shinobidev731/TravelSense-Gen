import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Navigation,
  ShieldCheck,
  AlertCircle,
  RefreshCw,
  Eye,
  EyeOff,
  ArrowLeft,
} from 'lucide-react';
import { useProvider } from '../context/ProviderContext';
import { HomeHubSelector } from '../components/HomeHubSelector';
import { NIGERIAN_STATES } from '../data/nigeriaLocations';

export function ProviderAuthPage({ mode = 'login' }) {
  const { login, registerOperator } = useProvider();
  const navigate = useNavigate();

  const [companyName, setCompanyName] = useState('');
  const [managerName, setManagerName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [hub, setHub] = useState('Lagos — Jibowu / Ojota Terminal');
  const [state, setState] = useState('Lagos');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (mode === 'register') {
      if (!hub.trim()) {
        setError('Please select or enter your Home Hub location.');
        return;
      }
      if (
        password.length < 8 ||
        !/[A-Z]/.test(password) ||
        !/[a-z]/.test(password) ||
        !/\d/.test(password)
      ) {
        setError('Password must be 8+ chars with uppercase, lowercase, and a number.');
        return;
      }
    }
    setSubmitting(true);
    try {
      if (mode === 'register') {
        const created = await registerOperator({
          companyName,
          managerName,
          email,
          phone,
          hub: hub.trim(),
          state,
          password,
        });
        navigate('/verify', { state: { email: created.email } });
        return;
      }
      const res = await login(email, password);
      if (res?.verificationRequired) {
        navigate('/verify', { state: { email: res.operator?.email || email } });
        return;
      }
      navigate('/');
    } catch (err) {
      setError(err.message || 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-lg w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-7 sm:p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#082052] text-white flex items-center justify-center shrink-0">
            <Navigation className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#0C1A3A]">
              {mode === 'register' ? 'Enroll Bus Operator' : 'Provider Console Login'}
            </h1>
            <p className="text-xs text-[#4B5B7C]">
              {mode === 'register'
                ? 'Set up your Nigerian operator hub, fleet, and live dispatch desk'
                : 'Sign in with your verified operator credentials'}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-[#F5F7FB] p-1 border border-[#DDE4F0]">
          <Link
            to="/login"
            className={`text-center py-2 rounded-xl text-xs font-extrabold transition-colors ${
              mode === 'login'
                ? 'bg-[#082052] text-white shadow-sm'
                : 'text-[#4B5B7C] hover:text-[#0C1A3A]'
            }`}
          >
            Sign In
          </Link>
          <Link
            to="/register"
            className={`text-center py-2 rounded-xl text-xs font-extrabold transition-colors ${
              mode === 'register'
                ? 'bg-[#082052] text-white shadow-sm'
                : 'text-[#4B5B7C] hover:text-[#0C1A3A]'
            }`}
          >
            Create Operator Account
          </Link>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <>
              <div>
                <label htmlFor="pv-co" className="block text-xs font-bold mb-1">Operator / Company Name *</label>
                <input
                  id="pv-co"
                  type="text"
                  required
                  placeholder="e.g. Peace Mass Transit"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2 text-sm"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-2.5">
                <div>
                  <label htmlFor="pv-mgr" className="block text-xs font-bold mb-1">Manager Name *</label>
                  <input
                    id="pv-mgr"
                    type="text"
                    required
                    placeholder="Babatunde Bakare"
                    value={managerName}
                    onChange={(e) => setManagerName(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label htmlFor="pv-ph" className="block text-xs font-bold mb-1">Phone *</label>
                  <input
                    id="pv-ph"
                    type="tel"
                    required
                    placeholder="+234 80..."
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>

              <HomeHubSelector
                id="pv-hub-search"
                label="Home Hub / Main Terminal *"
                value={hub}
                onChange={setHub}
                onSelectEntry={(entry) => setState(entry.state)}
              />

              <div>
                <label htmlFor="pv-state" className="block text-xs font-bold mb-1">Operating State *</label>
                <select
                  id="pv-state"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2 text-sm bg-white"
                >
                  {NIGERIAN_STATES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          <div>
            <label htmlFor="prov-email" className="block text-xs font-bold mb-1">Operator email *</label>
            <input
              id="prov-email"
              type="email"
              required
              autoComplete="email"
              placeholder="dispatch@operator.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="prov-pw" className="block text-xs font-bold">
                {mode === 'register' ? 'Password (8+ chars, Aa1) *' : 'Password *'}
              </label>
              {mode === 'login' && (
                <Link to="/forgot" className="text-xs font-bold text-[#014BAA] hover:underline">
                  Forgot password?
                </Link>
              )}
            </div>
            <div className="relative">
              <input
                id="prov-pw"
                type={showPw ? 'text' : 'password'}
                required
                minLength={mode === 'register' ? 8 : 1}
                autoComplete={mode === 'register' ? 'new-password' : 'current-password'}
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 pr-10 text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPw((v) => !v)}
                aria-label={showPw ? 'Hide password' : 'Show password'}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#4B5B7C] hover:text-[#0C1A3A] cursor-pointer"
              >
                {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] transition-colors cursor-pointer disabled:opacity-60"
          >
            {submitting
              ? 'Please wait...'
              : mode === 'register'
              ? 'Register & Verify Email'
              : 'Sign in to Dispatch'}
          </button>
        </form>

        <div className="pt-3 border-t border-[#DDE4F0] flex items-center justify-between text-xs text-[#4B5B7C]">
          <span className="inline-flex items-center gap-1 text-[#0F7855] font-semibold">
            <ShieldCheck className="w-4 h-4" /> Protected Operator Access
          </span>
          <Link to={mode === 'register' ? '/login' : '/register'} className="font-bold text-[#014BAA] hover:underline">
            {mode === 'register' ? 'Existing operator? Sign in' : 'Enroll new operator'}
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ProviderVerifyPage() {
  const { operator, verifyCode, resendOtp } = useProvider();
  const location = useLocation();
  const navigate = useNavigate();
  const [emailInput, setEmailInput] = useState(
    () => location.state?.email || operator?.email || ''
  );
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const email = emailInput.trim() || operator?.email || '';

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!email) {
      setError('Enter your registered operator email.');
      return;
    }
    setError('');
    setSubmitting(true);
    try {
      await verifyCode(email, code.trim());
      navigate('/');
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (!email) {
      setError('Enter your operator email first.');
      return;
    }
    setError('');
    setInfo('');
    try {
      const res = await resendOtp(email);
      setInfo(res.message || 'Verification code sent.');
    } catch (err) {
      setError(err.message || 'Unable to resend code');
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-8 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#082052] text-white flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-xl font-extrabold text-[#0C1A3A]">Verify Operator Email</h1>
            <p className="text-xs text-[#4B5B7C]">
              Enter the 6-digit verification code sent to your email
            </p>
          </div>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}
        {info && (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-[#0F7855]">
            {info}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pv-v-email" className="block text-xs font-bold mb-1">Operator email</label>
            <input
              id="pv-v-email"
              type="email"
              required
              value={emailInput}
              onChange={(e) => setEmailInput(e.target.value)}
              placeholder="dispatch@operator.ng"
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pv-otp" className="block text-xs font-bold mb-1">6-digit verification code</label>
            <input
              id="pv-otp"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="000000"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className="w-full text-center tracking-[0.45em] font-mono text-2xl font-extrabold rounded-xl border border-[#DDE4F0] px-4 py-3 text-[#0C1A3A]"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || code.length < 6}
            className="w-full py-3 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Verifying...' : 'Verify Operator Account'}
          </button>
        </form>

        <div className="pt-3 border-t border-[#DDE4F0] flex items-center justify-between text-xs text-[#4B5B7C]">
          <button
            type="button"
            onClick={handleResend}
            className="inline-flex items-center gap-1 font-bold text-[#014BAA] hover:underline cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Resend code
          </button>
          <Link to="/login" className="font-semibold hover:underline">
            Back to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ProviderForgotPasswordPage() {
  const { forgotPassword } = useProvider();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await forgotPassword(email);
      navigate('/reset', { state: { email } });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-8 space-y-5">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4B5B7C] hover:text-[#0C1A3A]">
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-[#0C1A3A]">Reset Operator Password</h1>
          <p className="text-xs text-[#4B5B7C] mt-1">
            We will dispatch a 6-digit reset verification code to your operator email.
          </p>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pv-fg-email" className="block text-xs font-bold mb-1">Operator email *</label>
            <input
              id="pv-fg-email"
              type="email"
              required
              placeholder="dispatch@operator.ng"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Sending code...' : 'Send reset code'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ProviderResetPasswordPage() {
  const { resetPassword } = useProvider();
  const location = useLocation();
  const navigate = useNavigate();
  const [email, setEmail] = useState(() => location.state?.email || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await resetPassword(email, code.trim(), password);
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Unable to reset password');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-8 space-y-5">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4B5B7C] hover:text-[#0C1A3A]">
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>
        <div>
          <h1 className="text-xl font-extrabold text-[#0C1A3A]">Choose New Password</h1>
          <p className="text-xs text-[#4B5B7C] mt-1">
            Enter your 6-digit reset code and a strong password (8+ chars, Aa1).
          </p>
        </div>

        {error && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="pv-rs-email" className="block text-xs font-bold mb-1">Operator email *</label>
            <input
              id="pv-rs-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <div>
            <label htmlFor="pv-rs-code" className="block text-xs font-bold mb-1">Reset verification code *</label>
            <input
              id="pv-rs-code"
              type="text"
              inputMode="numeric"
              maxLength={6}
              required
              placeholder="6-digit code"
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm font-mono tracking-widest"
            />
          </div>
          <div>
            <label htmlFor="pv-rs-pw" className="block text-xs font-bold mb-1">New password (8+ chars, Aa1) *</label>
            <input
              id="pv-rs-pw"
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#082052] text-white text-sm font-bold hover:bg-[#014BAA] cursor-pointer disabled:opacity-60"
          >
            {submitting ? 'Updating password...' : 'Save new password'}
          </button>
        </form>
      </div>
    </div>
  );
}
