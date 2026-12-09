import { Link } from 'react-router-dom';
import {
  Navigation,
  MapPin,
  ShieldCheck,
  CloudSun,
  ArrowRight,
  Compass,
} from 'lucide-react';

export function WelcomePage() {
  return (
    <div className="min-h-dvh bg-[#F5F7FB] flex items-center justify-center p-4 sm:p-8">
      <div className="max-w-5xl w-full rounded-3xl bg-white border border-[#DDE4F0] shadow-xl overflow-hidden grid md:grid-cols-2">
        {/* Left Navy Visual Column */}
        <div className="bg-[#082052] text-white p-8 sm:p-10 flex flex-col justify-between relative overflow-hidden">
          <div className="absolute -right-24 -top-24 w-72 h-72 rounded-full bg-[#014BAA]/40 blur-2xl" />

          <div className="relative z-10 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#082052] flex items-center justify-center">
              <Navigation className="w-5 h-5 fill-current" aria-hidden="true" />
            </div>
            <span className="text-xl font-extrabold tracking-tight">TravelSense</span>
          </div>

          <div className="relative z-10 my-8 rounded-2xl bg-white/10 border border-white/15 p-5 backdrop-blur-sm space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-blue-200">
                Live Corridor Sync
              </span>
              <span className="inline-flex items-center gap-1 rounded-full bg-white text-[#082052] px-2.5 py-0.5 text-xs font-extrabold">
                <CloudSun className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" />
                Live Telemetry
              </span>
            </div>

            <div className="flex items-center justify-between gap-2 text-sm font-bold pt-2">
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-white text-[#082052] text-xs flex items-center justify-center font-extrabold">
                  A
                </span>
                <span>Lagos</span>
              </div>
              <div className="flex-1 h-0.5 border-t-2 border-dashed border-blue-300/60 mx-2" />
              <div className="flex items-center gap-2">
                <span className="w-6 h-6 rounded-full bg-emerald-400 text-[#082052] text-xs flex items-center justify-center font-extrabold">
                  B
                </span>
                <span>Destination</span>
              </div>
            </div>

            <p className="text-xs text-blue-100">
              Real accounts, live coach dispatches from registered Nigerian operators, and synchronized safety advisories.
            </p>
          </div>

          <div className="relative z-10 space-y-2">
            <h2 className="text-2xl font-extrabold leading-tight">
              Corridor intelligence before every Nigerian highway journey.
            </h2>
            <p className="text-sm text-blue-200">
              Sign up to create your personal travel workspace, book dispatched buses, and stay synced.
            </p>
          </div>
        </div>

        {/* Right Action Column */}
        <div className="p-8 sm:p-10 flex flex-col justify-center space-y-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EBF2FF] px-3 py-1 text-xs font-bold text-[#014BAA]">
              <Compass className="w-3.5 h-3.5" aria-hidden="true" />
              Traveler Portal
            </span>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-[#0C1A3A] mt-3">
              Plan better. Travel smarter.
            </h1>
            <p className="text-sm text-[#4B5B7C] mt-2">
              Create your traveler account or sign in with your registered credentials to plan trips and reserve verified operator seats.
            </p>
          </div>

          <div className="space-y-3">
            <Link
              to="/signup"
              className="w-full py-3.5 px-5 rounded-xl bg-[#014BAA] text-white font-bold text-sm hover:bg-[#0029FF] transition-colors flex items-center justify-center gap-2 shadow-sm"
            >
              Create traveler account
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </Link>

            <Link
              to="/login"
              className="w-full py-3.5 px-5 rounded-xl bg-[#082052] text-white font-bold text-sm hover:bg-[#103275] transition-colors flex items-center justify-center"
            >
              Log in to existing account
            </Link>
          </div>

          <div className="pt-4 border-t border-[#DDE4F0] flex flex-wrap items-center justify-between gap-2 text-xs text-[#4B5B7C]">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#0F7855]" aria-hidden="true" />
              Live synced authentication
            </span>
            <div className="flex items-center gap-3 font-semibold text-[#014BAA]">
              <Link to="/terms" className="hover:underline">Terms</Link>
              <Link to="/privacy" className="hover:underline">Privacy</Link>
            </div>
          </div>

          <div className="rounded-xl bg-[#F5F7FB] border border-[#DDE4F0] p-3 text-xs text-[#4B5B7C] flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-[#014BAA]" aria-hidden="true" />
              Provider & Admin Consoles
            </span>
            <span className="font-semibold text-[#0C1A3A]">:5174 / :5175</span>
          </div>
        </div>
      </div>
    </div>
  );
}
