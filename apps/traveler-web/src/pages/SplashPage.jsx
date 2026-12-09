import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Navigation } from 'lucide-react';
import { useApp } from '../context/AppContext';

export function SplashPage() {
  const navigate = useNavigate();
  const { isAuthenticated, onboardingCompleted } = useApp();

  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isAuthenticated) {
        navigate('/welcome', { replace: true });
      } else if (!onboardingCompleted) {
        navigate('/onboarding/0', { replace: true });
      } else {
        navigate('/home', { replace: true });
      }
    }, 1500);
    return () => clearTimeout(timer);
  }, [isAuthenticated, onboardingCompleted, navigate]);

  return (
    <div className="min-h-dvh bg-[#082052] text-white flex flex-col items-center justify-center px-6 relative overflow-hidden">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_rgba(1,75,170,0.45),_transparent_55%)]" />
      <div className="relative z-10 flex flex-col items-center text-center animate-page-enter">
        <div className="w-20 h-20 rounded-3xl bg-white text-[#082052] flex items-center justify-center shadow-2xl mb-6">
          <Navigation className="w-10 h-10 fill-current" aria-hidden="true" />
        </div>
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight">
          TravelSense
        </h1>
        <p className="text-blue-200 text-sm sm:text-base mt-2 font-medium">
          Plan better. Travel smarter across Nigeria.
        </p>

        <div className="mt-10 w-44 h-1.5 rounded-full bg-white/15 overflow-hidden">
          <div className="h-full bg-white rounded-full animate-pulse w-2/3" />
        </div>
        <button
          type="button"
          onClick={() => navigate(isAuthenticated ? '/home' : '/welcome')}
          className="mt-6 text-xs font-semibold text-blue-200 hover:text-white underline cursor-pointer"
        >
          Continue immediately
        </button>
      </div>
    </div>
  );
}
