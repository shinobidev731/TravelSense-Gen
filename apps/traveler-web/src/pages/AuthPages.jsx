import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Navigation, Eye, EyeOff, ArrowLeft, CheckCircle2, AlertCircle, RefreshCw } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { HomeHubSelector } from '../components/HomeHubSelector';

function AuthLayout({ title, subtitle, backTo = '/welcome', children }) {
  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-md w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-7 sm:p-8 space-y-6 animate-page-enter">
        <div className="flex items-center justify-between">
          <Link
            to={backTo}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#4B5B7C] hover:text-[#0C1A3A]"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Back
          </Link>
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#082052] text-white flex items-center justify-center">
              <Navigation className="w-4 h-4 fill-current" aria-hidden="true" />
            </div>
            <span className="font-extrabold text-sm text-[#082052]">TravelSense</span>
          </div>
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-[#0C1A3A]">{title}</h1>
          {subtitle && <p className="text-sm text-[#4B5B7C] mt-1">{subtitle}</p>}
        </div>

        {children}
      </div>
    </div>
  );
}

export function LoginPage() {
  const { login } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const result = await login(email, password);
      if (result.verificationRequired) {
        navigate('/verify');
      } else if (!result.user.onboardingCompleted) {
        navigate('/onboarding/0');
      } else {
        navigate('/home');
      }
    } catch (err) {
      setError(err.message || 'Unable to log in');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Log in to TravelSense"
      subtitle="Enter your registered credentials to access your trips and corridor alerts."
    >
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="login-email" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            Email address
          </label>
          <span id="login-email-hint" className="block text-[11px] text-[#4B5B7C] mb-1">
            Format: you@example.com
          </span>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            aria-describedby="login-email-hint"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label htmlFor="login-pw" className="text-xs font-bold text-[#0C1A3A]">
              Password
            </label>
            <Link to="/forgot" className="text-xs font-bold text-[#014BAA] hover:underline">
              Forgot password?
            </Link>
          </div>
          <div className="relative">
            <input
              id="login-pw"
              type={showPw ? 'text' : 'password'}
              required
              minLength={8}
              autoComplete="current-password"
              placeholder="Enter your password"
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
          className="w-full py-3 rounded-xl bg-[#014BAA] text-white font-bold text-sm hover:bg-[#0029FF] transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Verifying credentials...' : 'Log in'}
        </button>
      </form>

      <p className="text-center text-xs text-[#4B5B7C]">
        Don&apos;t have an account yet?{' '}
        <Link to="/signup" className="font-bold text-[#014BAA] hover:underline">
          Create account
        </Link>
      </p>
    </AuthLayout>
  );
}

export function SignUpPage() {
  const { signup } = useApp();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [homeCity, setHomeCity] = useState('Lagos');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await signup({ name, email, phone, password, homeCity });
      navigate('/verify');
    } catch (err) {
      setError(err.message || 'Sign up failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Create traveler account"
      subtitle="Email verification is required before activating your travel workspace."
    >
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E] flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="su-name" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            Full name
          </label>
          <input
            id="su-name"
            type="text"
            required
            autoComplete="name"
            placeholder="e.g. Chioma Eze"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="su-email" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            Email address
          </label>
          <input
            id="su-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div className="space-y-4">
          <div>
            <label htmlFor="su-phone" className="block text-xs font-bold text-[#0C1A3A] mb-1">
              Phone number
            </label>
            <input
              id="su-phone"
              type="tel"
              required
              autoComplete="tel"
              placeholder="+234 803..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
          <HomeHubSelector
            id="su-hub-search"
            label="Home Hub (location across Nigeria)"
            value={homeCity}
            onChange={setHomeCity}
          />
        </div>
        <div>
          <label htmlFor="su-pw" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            Password
          </label>
          <p id="su-pw-rules" className="text-[11px] text-[#4B5B7C] mb-1.5">
            Minimum 8 characters with uppercase, lowercase, and a number.
          </p>
          <input
            id="su-pw"
            type="password"
            required
            minLength={8}
            pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}"
            aria-describedby="su-pw-rules"
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-[#014BAA] text-white font-bold text-sm hover:bg-[#0029FF] transition-colors cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Creating account...' : 'Create account'}
        </button>
      </form>

      <p className="text-center text-xs text-[#4B5B7C]">
        Already registered?{' '}
        <Link to="/login" className="font-bold text-[#014BAA] hover:underline">
          Log in
        </Link>
      </p>
    </AuthLayout>
  );
}

export function VerifyPage() {
  const { user, verifyCode, resendOtp } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState(user.email || '');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const verifiedAccount = await verifyCode(email || user.email, code);
      if (!verifiedAccount.onboardingCompleted) {
        navigate('/onboarding/0');
      } else {
        navigate('/home');
      }
    } catch (err) {
      setError(err.message || 'Verification failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Verify your email"
      subtitle={`Enter the 6-digit verification code sent to ${email || 'your email'}. Codes expire after 10 minutes.`}
      backTo="/login"
    >
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E]">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {!user.email && (
          <div>
            <label htmlFor="otp-email" className="block text-xs font-bold text-[#0C1A3A] mb-1">
              Email address
            </label>
            <input
              id="otp-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
            />
          </div>
        )}
        <div>
          <label htmlFor="otp-code" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            6-digit verification code
          </label>
          <input
            id="otp-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full text-center tracking-[0.45em] font-extrabold text-xl rounded-xl border border-[#DDE4F0] py-3"
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="w-full py-3 rounded-xl bg-[#014BAA] text-white font-bold text-sm hover:bg-[#0029FF] cursor-pointer disabled:opacity-60"
        >
          {submitting ? 'Verifying...' : 'Verify & Continue'}
        </button>

        <button
          type="button"
          onClick={async () => {
            setError('');
            try {
              await resendOtp(email || user.email);
            } catch (err) {
              setError(err.message);
            }
          }}
          className="w-full inline-flex items-center justify-center gap-1.5 py-2.5 rounded-xl border border-[#DDE4F0] text-xs font-bold text-[#014BAA] hover:bg-[#F5F7FB] cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
          Resend verification code
        </button>
      </form>
    </AuthLayout>
  );
}

export function ForgotPasswordPage() {
  const { forgotPassword } = useApp();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');

  return (
    <AuthLayout
      title="Reset your password"
      subtitle="We will send a 6-digit reset verification code to your registered email."
      backTo="/login"
    >
      <form
        onSubmit={async (e) => {
          e.preventDefault();
          await forgotPassword(email);
          navigate(`/reset?email=${encodeURIComponent(email)}`);
        }}
        className="space-y-4"
      >
        <div>
          <label htmlFor="forgot-email" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            Email address
          </label>
          <input
            id="forgot-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#014BAA] text-white font-bold text-sm hover:bg-[#0029FF] cursor-pointer"
        >
          Send reset code
        </button>
      </form>
    </AuthLayout>
  );
}

export function ResetPasswordPage() {
  const { resetPassword } = useApp();
  const navigate = useNavigate();
  const params = new URLSearchParams(window.location.search);
  const [email, setEmail] = useState(params.get('email') || '');
  const [code, setCode] = useState('');
  const [pw, setPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (pw !== confirm) {
      setError('Passwords do not match');
      return;
    }
    try {
      await resetPassword(email, code, pw);
      navigate('/login');
    } catch (err) {
      setError(err.message || 'Password reset failed');
    }
  };

  return (
    <AuthLayout
      title="Choose a new password"
      subtitle="Enter the 6-digit reset code and your new password."
      backTo="/login"
    >
      {error && (
        <div className="rounded-xl bg-red-50 border border-red-200 px-3.5 py-2.5 text-xs font-semibold text-[#B3261E]">
          {error}
        </div>
      )}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="rst-email" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            Account email
          </label>
          <input
            id="rst-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="rst-code" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            6-digit reset code
          </label>
          <input
            id="rst-code"
            type="text"
            inputMode="numeric"
            maxLength={6}
            required
            placeholder="000000"
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm font-mono"
          />
        </div>
        <div>
          <label htmlFor="new-pw" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            New password (8+ chars, upper, lower, number)
          </label>
          <input
            id="new-pw"
            type="password"
            required
            minLength={8}
            pattern="(?=.*\d)(?=.*[a-z])(?=.*[A-Z]).{8,}"
            value={pw}
            onChange={(e) => setPw(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>
        <div>
          <label htmlFor="confirm-pw" className="block text-xs font-bold text-[#0C1A3A] mb-1">
            Confirm password
          </label>
          <input
            id="confirm-pw"
            type="password"
            required
            minLength={8}
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            className="w-full rounded-xl border border-[#DDE4F0] px-3.5 py-2.5 text-sm"
          />
        </div>
        <button
          type="submit"
          className="w-full py-3 rounded-xl bg-[#014BAA] text-white font-bold text-sm hover:bg-[#0029FF] cursor-pointer"
        >
          Update password
        </button>
      </form>
    </AuthLayout>
  );
}

export function LegalPage({ type }) {
  const isTerms = type === 'terms';
  return (
    <div className="min-h-dvh bg-[#F5F7FB] py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white rounded-3xl border border-[#DDE4F0] p-8 space-y-5 shadow-sm">
        <Link
          to="/welcome"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-[#014BAA] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          Back to Welcome
        </Link>
        <h1 className="text-2xl font-extrabold text-[#0C1A3A]">
          {isTerms ? 'TravelSense Terms of Service' : 'TravelSense Privacy Notice'}
        </h1>
        <p className="text-sm text-[#4B5B7C] leading-relaxed">
          {isTerms
            ? 'TravelSense provides pre-trip corridor weather briefings, verified bus dispatch bookings, and safety check-in tools across Nigeria.'
            : 'We process traveler profile details, verified email status, emergency contacts, and bookings strictly under Nigeria Data Protection Act (NDPA) standards.'}
        </p>
        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 flex items-center gap-3 text-xs text-[#0F7855] font-semibold">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          TravelSense 2026
        </div>
      </div>
    </div>
  );
}
