import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import {
  MapPin,
  Bell,
  ShieldCheck,
  Navigation,
  CloudSun,
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useApp } from '../context/AppContext';

const STEP_META = [
  {
    title: 'How often do you travel between cities?',
    subtitle: 'We tailor corridor frequency alerts and departure digests to your pace.',
    type: 'frequency',
  },
  {
    title: 'What matters most before departure?',
    subtitle: 'Select all signals you want surfaced at the top of your trip briefing.',
    type: 'priorities',
  },
  {
    title: 'Allow device location guidance',
    subtitle: 'Your browser will ask directly for location access so we can guide terminal arrivals.',
    type: 'location',
  },
  {
    title: 'Enable device safety & weather alerts',
    subtitle: 'Your browser will prompt for notification permission for rain shifts and safety bulletins.',
    type: 'notifications',
  },
  {
    title: 'Ready to travel smarter',
    subtitle: 'Your personalized TravelSense workspace is configured for Nigerian highways.',
    type: 'ready',
  },
];

export function OnboardingPage() {
  const { step: stepParam } = useParams();
  const navigate = useNavigate();
  const { user, completeOnboarding } = useApp();

  const currentStep = Math.min(STEP_META.length - 1, Math.max(0, Number(stepParam) || 0));
  const meta = STEP_META[currentStep];
  const homeOrigin = user?.homeCity || 'Lagos';

  const [frequency, setFrequency] = useState('Monthly intercity trips');
  const [priorities, setPriorities] = useState(['Weather forecasts', 'Road safety alerts', 'Accurate ETAs']);
  const [locationStatus, setLocationStatus] = useState('prompt');
  const [notifStatus, setNotifStatus] = useState(() =>
    typeof Notification !== 'undefined' ? Notification.permission : 'unsupported'
  );

  const requestedLocationRef = useRef(false);
  const requestedNotifRef = useRef(false);

  const requestDeviceLocation = useCallback(() => {
    if (requestedLocationRef.current) return;
    requestedLocationRef.current = true;
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setTimeout(() => setLocationStatus('unsupported'), 0);
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => setLocationStatus('granted'),
      (err) => {
        setLocationStatus(err?.code === 1 ? 'denied' : 'unavailable');
      },
      { timeout: 12000 }
    );
  }, []);

  const requestDeviceNotifications = useCallback(() => {
    if (requestedNotifRef.current) return;
    requestedNotifRef.current = true;
    if (typeof Notification === 'undefined') {
      setTimeout(() => setNotifStatus('unsupported'), 0);
      return;
    }
    if (Notification.permission !== 'default') {
      setTimeout(() => setNotifStatus(Notification.permission), 0);
      return;
    }
    try {
      const maybePromise = Notification.requestPermission((legacyResult) => {
        setNotifStatus(legacyResult);
      });
      if (maybePromise && typeof maybePromise.then === 'function') {
        maybePromise
          .then((res) => setNotifStatus(res))
          .catch(() => setNotifStatus(Notification.permission));
      }
    } catch {
      setTimeout(() => setNotifStatus(Notification.permission || 'denied'), 0);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    const t = setTimeout(() => {
      if (cancelled) return;
      if (meta.type === 'location') {
        if (navigator.permissions?.query) {
          navigator.permissions
            .query({ name: 'geolocation' })
            .then((perm) => {
              if (cancelled) return;
              setLocationStatus(perm.state);
              if (perm.state === 'prompt') requestDeviceLocation();
            })
            .catch(() => requestDeviceLocation());
        } else {
          requestDeviceLocation();
        }
      } else if (meta.type === 'notifications') {
        requestDeviceNotifications();
      }
    }, 0);
    return () => {
      cancelled = true;
      clearTimeout(t);
    };
  }, [meta.type, requestDeviceLocation, requestDeviceNotifications]);

  const togglePriority = (item) => {
    setPriorities((prev) =>
      prev.includes(item) ? prev.filter((p) => p !== item) : [...prev, item]
    );
  };

  const goNext = () => {
    if (currentStep < STEP_META.length - 1) {
      const nextStep = currentStep + 1;
      const nextMeta = STEP_META[nextStep];
      if (nextMeta?.type === 'location') requestDeviceLocation();
      if (nextMeta?.type === 'notifications') requestDeviceNotifications();
      navigate(`/onboarding/${nextStep}`);
    } else {
      completeOnboarding({
        defaultOrigin: homeOrigin,
        alertSensitivity: notifStatus === 'granted' ? 'All corridor advisories' : 'Critical only',
      });
      navigate('/home');
    }
  };

  const handleSkip = () => {
    completeOnboarding({ defaultOrigin: homeOrigin });
    navigate('/home');
  };

  const renderPermissionStateLabel = (status, kind) => {
    if (status === 'granted') {
      return {
        tone: 'bg-emerald-50 border-emerald-200 text-[#0F7855]',
        text: kind === 'location' ? 'Device location permission granted' : 'Device notifications enabled',
      };
    }
    if (status === 'denied') {
      return {
        tone: 'bg-red-50 border-red-200 text-[#B3261E]',
        text:
          kind === 'location'
            ? 'Location permission blocked in browser settings'
            : 'Notification permission blocked in browser settings',
      };
    }
    if (status === 'unsupported') {
      return {
        tone: 'bg-slate-100 border-slate-200 text-[#4B5B7C]',
        text:
          kind === 'location'
            ? 'Device geolocation unavailable in this browser'
            : 'Browser notifications unavailable on this device',
      };
    }
    return {
      tone: 'bg-white border-[#DDE4F0] text-[#014BAA]',
      text: 'Waiting for your browser permission prompt response...',
    };
  };

  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4 sm:p-6">
      <div className="max-w-xl w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl p-7 sm:p-9 space-y-6 animate-page-enter">
        {/* Top bar */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#082052] text-white flex items-center justify-center">
              <Navigation className="w-4 h-4 fill-current" aria-hidden="true" />
            </div>
            <span className="font-extrabold text-sm text-[#082052]">
              Step {currentStep + 1} of {STEP_META.length}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSkip}
            className="text-xs font-bold text-[#4B5B7C] hover:text-[#0C1A3A] cursor-pointer"
          >
            Skip setup
          </button>
        </div>

        {/* Segmented progress bars */}
        <div className="grid grid-cols-5 gap-2" aria-label="Onboarding progress">
          {STEP_META.map((_, idx) => (
            <div
              key={idx}
              className={`h-1.5 rounded-full transition-colors ${
                idx <= currentStep ? 'bg-[#014BAA]' : 'bg-[#DDE4F0]'
              }`}
            />
          ))}
        </div>

        <div>
          <h1 className="text-2xl font-extrabold text-[#0C1A3A]">{meta.title}</h1>
          <p className="text-sm text-[#4B5B7C] mt-1">{meta.subtitle}</p>
        </div>

        {/* Step Bodies */}
        {meta.type === 'frequency' && (
          <div className="space-y-2.5">
            {[
              'Weekly commuter (Lagos–Ibadan / Ogun)',
              'Monthly intercity trips',
              'Seasonal & holiday travel',
              'Occasional first-time planner',
            ].map((option) => (
              <button
                key={option}
                type="button"
                onClick={() => setFrequency(option)}
                className={`w-full text-left px-4 py-3.5 rounded-2xl border text-sm font-bold flex items-center justify-between transition-colors cursor-pointer ${
                  frequency === option
                    ? 'border-[#014BAA] bg-[#EBF2FF] text-[#082052]'
                    : 'border-[#DDE4F0] bg-white text-[#4B5B7C] hover:bg-[#F5F7FB]'
                }`}
              >
                <span>{option}</span>
                {frequency === option && <CheckCircle2 className="w-4 h-4 text-[#014BAA]" />}
              </button>
            ))}
          </div>
        )}

        {meta.type === 'priorities' && (
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              'Weather forecasts',
              'Road safety alerts',
              'Accurate ETAs',
              'Verified bus operators',
              'Trip budget caps',
              'Emergency contact check-ins',
            ].map((item) => {
              const active = priorities.includes(item);
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => togglePriority(item)}
                  className={`p-3.5 rounded-2xl border text-left text-xs font-bold flex items-center justify-between transition-colors cursor-pointer ${
                    active
                      ? 'border-[#014BAA] bg-[#EBF2FF] text-[#082052]'
                      : 'border-[#DDE4F0] bg-white text-[#4B5B7C] hover:bg-[#F5F7FB]'
                  }`}
                >
                  <span>{item}</span>
                  {active && <CheckCircle2 className="w-4 h-4 text-[#014BAA] shrink-0" />}
                </button>
              );
            })}
          </div>
        )}

        {meta.type === 'location' && (() => {
          const badge = renderPermissionStateLabel(locationStatus, 'location');
          return (
            <div className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#EBF2FF] text-[#014BAA] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0C1A3A]">Device Geolocation Request</p>
                  <p className="text-xs text-[#4B5B7C] mt-1">
                    Respond to your browser&apos;s location permission dialog to enable terminal directions and live highway progress checks.
                  </p>
                </div>
              </div>
              <div className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 ${badge.tone}`}>
                {locationStatus === 'denied' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{badge.text}</span>
              </div>
            </div>
          );
        })()}

        {meta.type === 'notifications' && (() => {
          const badge = renderPermissionStateLabel(notifStatus, 'notifications');
          return (
            <div className="rounded-2xl border border-[#DDE4F0] bg-[#F5F7FB] p-5 space-y-4">
              <div className="flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-amber-100 text-[#8A4E05] flex items-center justify-center shrink-0">
                  <Bell className="w-5 h-5" aria-hidden="true" />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#0C1A3A]">Device Notification Request</p>
                  <p className="text-xs text-[#4B5B7C] mt-1">
                    Respond to your browser&apos;s notification prompt for real-time corridor rainfall and departure alerts.
                  </p>
                </div>
              </div>
              <div className={`rounded-xl border px-3.5 py-2.5 text-xs font-bold flex items-center gap-2 ${badge.tone}`}>
                {notifStatus === 'denied' ? (
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                )}
                <span>{badge.text}</span>
              </div>
            </div>
          );
        })()}

        {meta.type === 'ready' && (
          <div className="rounded-2xl bg-[#082052] text-white p-5 space-y-3">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" aria-hidden="true" />
              Workspace Ready
            </div>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-blue-200 block">Home Hub</span>
                <strong className="text-sm">{homeOrigin}</strong>
              </div>
              <div className="rounded-xl bg-white/10 p-3">
                <span className="text-blue-200 block">Active Priorities</span>
                <strong className="text-sm">{priorities.length} signals</strong>
              </div>
            </div>
            <div className="flex items-center gap-2 text-xs text-blue-100 pt-1">
              <CloudSun className="w-4 h-4 shrink-0" aria-hidden="true" />
              Live weather, route comparison, and e-tickets are ready.
            </div>
          </div>
        )}

        {/* Footer buttons */}
        <div className="pt-2 flex items-center justify-between gap-3">
          {currentStep > 0 ? (
            <button
              type="button"
              onClick={() => navigate(`/onboarding/${currentStep - 1}`)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#DDE4F0] text-sm font-bold text-[#0C1A3A] hover:bg-[#F5F7FB] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" aria-hidden="true" />
              Back
            </button>
          ) : (
            <div />
          )}
          <button
            type="button"
            onClick={goNext}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-[#014BAA] text-white text-sm font-bold hover:bg-[#0029FF] transition-colors cursor-pointer"
          >
            {currentStep === STEP_META.length - 1 ? 'Open TravelSense Home' : 'Continue'}
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
}
