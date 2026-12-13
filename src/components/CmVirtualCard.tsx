import React, { useState, useMemo } from 'react';
import {
  Clock,
  ShieldCheck,
  Sparkles,
  Wifi,
  Bell,
  CheckCircle2,
  Send,
  QrCode,
  ArrowRightLeft,
  Globe,
  Lock
} from 'lucide-react';
import { useApp } from '../hooks/useAppStore';
import { formatCurrency } from '../lib/utils';
import cmLogo from '../assets/images/cm_official_logo.jpg';
import toast from 'react-hot-toast';

interface CmVirtualCardProps {
  onOpenSend?: () => void;
  onOpenReceive?: () => void;
  onOpenP2P?: () => void;
}

type CardTheme = 'gold' | 'carbon' | 'emerald';

export function CmVirtualCard({ onOpenSend, onOpenReceive, onOpenP2P }: CmVirtualCardProps) {
  const { user } = useApp();
  const [cardNetwork, setCardNetwork] = useState<'VISA' | 'MASTERCARD'>('VISA');
  const [cardTheme, setCardTheme] = useState<CardTheme>('gold');
  const [waitlistJoined, setWaitlistJoined] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`cm_card_waitlist_${user?.uid || ''}`) === 'true';
    } catch {
      return false;
    }
  });

  const lastFour = useMemo(() => {
    const seed = (user?.uid || 'CMNETWORK').replace(/[^a-zA-Z0-9]/g, '');
    let num = '';
    for (let i = 0; i < seed.length; i++) {
      num += String(seed.charCodeAt(i) % 10);
    }
    return (num + '8840').slice(-4);
  }, [user?.uid]);

  if (!user) return null;

  const isKycVerified = user.kycStatus === 'verified' || user.role === 'admin';
  const cmBalance = user.balance || 0;
  const usdtBalance = user.usdtBalance || 0;
  const estimatedUsd = cmBalance * 5.10 + usdtBalance;

  const prefix = cardNetwork === 'VISA' ? '4532' : '5412';
  const maskedNumber = `${prefix}   ••••   ••••   ${lastFour}`;

  const themeStyles: Record<CardTheme, { bg: string; border: string; accent: string; chip: string; label: string }> = {
    gold: {
      bg: 'bg-[radial-gradient(ellipse_at_top_right,_rgba(255,215,0,0.24),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(184,134,11,0.16),_transparent_55%),linear-gradient(135deg,#211b0c_0%,#0f0d08_52%,#050504_100%)]',
      border: 'border-[#FFD700]/60 shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_40px_rgba(255,215,0,0.12)]',
      accent: 'text-[#FFD700]',
      chip: 'from-[#f8e08e] via-[#d4af37] to-[#9b7416]',
      label: 'Obsidian Gold'
    },
    carbon: {
      bg: 'bg-[radial-gradient(ellipse_at_top_right,_rgba(255,255,255,0.14),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(255,215,0,0.10),_transparent_55%),linear-gradient(135deg,#1f2127_0%,#101114_55%,#060608_100%)]',
      border: 'border-white/25 shadow-[0_24px_60px_rgba(0,0,0,0.85)]',
      accent: 'text-gray-200',
      chip: 'from-gray-200 via-gray-400 to-gray-500',
      label: 'Titanium Black'
    },
    emerald: {
      bg: 'bg-[radial-gradient(ellipse_at_top_right,_rgba(16,185,129,0.22),_transparent_55%),radial-gradient(ellipse_at_bottom_left,_rgba(255,215,0,0.12),_transparent_55%),linear-gradient(135deg,#0c2118_0%,#08120e_55%,#050706_100%)]',
      border: 'border-emerald-400/45 shadow-[0_24px_60px_rgba(0,0,0,0.85),0_0_35px_rgba(16,185,129,0.10)]',
      accent: 'text-emerald-300',
      chip: 'from-[#f8e08e] via-[#d4af37] to-[#9b7416]',
      label: 'Emerald Reserve'
    }
  };

  const activeStyle = themeStyles[cardTheme];

  const handleToggleWaitlist = () => {
    const next = !waitlistJoined;
    setWaitlistJoined(next);
    try {
      localStorage.setItem(`cm_card_waitlist_${user.uid}`, String(next));
    } catch {
      // ignore storage failure
    }
    toast.success(
      next
        ? 'You are registered for CM Virtual Card early access!'
        : 'Early access notification paused.',
      { icon: next ? '🔔' : '🔕' }
    );
  };

  return (
    <div className="bg-[#0f0e0b] border border-[#FFD700]/30 rounded-3xl p-5 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-lg bg-amber-500/15 border border-amber-500/35 text-[#FFD700] text-[11px] font-black uppercase tracking-wider">
              <Clock className="w-3 h-3" /> Coming Soon
            </span>
            <span className="text-xs text-gray-400 font-medium">· Phase 2 Global Spend</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            CM Platinum Virtual Card
          </h2>
          <p className="text-xs text-gray-400">
            Spend your CM Coin &amp; USDT reserves worldwide with instant virtual issuance — launching soon.
          </p>
        </div>

        {/* Network + Finish Switcher */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-black/70 border border-white/10">
            <button
              type="button"
              onClick={() => setCardNetwork('VISA')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                cardNetwork === 'VISA' ? 'bg-[#FFD700] text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              VISA
            </button>
            <button
              type="button"
              onClick={() => setCardNetwork('MASTERCARD')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                cardNetwork === 'MASTERCARD' ? 'bg-[#FFD700] text-black' : 'text-gray-400 hover:text-white'
              }`}
            >
              Mastercard
            </button>
          </div>

          <div className="flex items-center gap-1.5 p-1.5 rounded-xl bg-black/70 border border-white/10">
            {(['gold', 'carbon', 'emerald'] as CardTheme[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setCardTheme(t)}
                title={themeStyles[t].label}
                aria-label={themeStyles[t].label}
                className={`w-5 h-5 rounded-full border transition-transform ${
                  cardTheme === t ? 'scale-110 ring-2 ring-[#FFD700] border-white' : 'border-white/25 opacity-70 hover:opacity-100'
                } ${
                  t === 'gold'
                    ? 'bg-gradient-to-br from-[#FFD700] to-[#7a5a0b]'
                    : t === 'carbon'
                    ? 'bg-gradient-to-br from-gray-300 to-gray-800'
                    : 'bg-gradient-to-br from-emerald-400 to-emerald-900'
                }`}
              />
            ))}
          </div>
        </div>
      </div>

      {/* Main Split: Realistic Metallic Card + Launch Details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        {/* Left: Luxury Metallic Virtual Card */}
        <div className="lg:col-span-7 flex flex-col items-center">
          <div
            className={`w-full max-w-[460px] aspect-[1.586/1] rounded-[24px] p-5 sm:p-7 border relative overflow-hidden flex flex-col justify-between transition-all duration-300 ${activeStyle.bg} ${activeStyle.border}`}
          >
            {/* Subtle Metallic Sheen Overlay */}
            <div
              className="absolute inset-0 opacity-25 pointer-events-none"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(125deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 9px)'
              }}
            />

            {/* Top Corner Coming Soon Ribbon */}
            <div className="flex items-start justify-between relative z-10">
              <div className="flex items-center gap-2.5">
                <img
                  src={cmLogo}
                  alt="CM Network"
                  className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl object-contain bg-black border border-[#FFD700]/50 shadow-md"
                />
                <div>
                  <span className="text-xs sm:text-sm font-black tracking-[0.18em] text-white block">
                    CM NETWORK
                  </span>
                  <span className={`text-[10px] font-bold tracking-widest uppercase ${activeStyle.accent}`}>
                    {themeStyles[cardTheme].label}
                  </span>
                </div>
              </div>

              <div className="flex flex-col items-end gap-1">
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-black/75 border border-[#FFD700]/45 text-[#FFD700] text-[10px] font-black uppercase tracking-wider backdrop-blur-sm">
                  <Clock className="w-3 h-3" /> Coming Soon
                </span>
              </div>
            </div>

            {/* Middle: Realistic EMV Metallic Chip + Contactless + Number */}
            <div className="space-y-3 sm:space-y-4 relative z-10 my-auto py-2">
              <div className="flex items-center justify-between">
                {/* Metallic Gold EMV Chip */}
                <div
                  className={`w-11 h-8 sm:w-12 sm:h-9 rounded-lg bg-gradient-to-br ${activeStyle.chip} border border-black/30 p-1 relative overflow-hidden shadow-inner`}
                >
                  <div className="w-full h-full border border-black/25 rounded-sm grid grid-cols-3 grid-rows-2 gap-[1px]">
                    <span className="border-r border-b border-black/20" />
                    <span className="border-r border-b border-black/20" />
                    <span className="border-b border-black/20" />
                    <span className="border-r border-black/20" />
                    <span className="border-r border-black/20" />
                    <span />
                  </div>
                </div>

                {/* Contactless Wave Icon */}
                <div className="flex items-center gap-2 text-white/60">
                  <Wifi className="w-5 h-5 rotate-90" />
                </div>
              </div>

              {/* Card Number */}
              <div>
                <p className="text-base sm:text-[21px] font-mono font-bold tracking-[0.14em] text-white/95 tabular-nums drop-shadow-sm">
                  {maskedNumber}
                </p>
              </div>
            </div>

            {/* Bottom Row: Holder, Valid Thru, Network Brand */}
            <div className="flex items-end justify-between relative z-10 pt-2 border-t border-white/10">
              <div className="flex items-center gap-5 sm:gap-7">
                <div>
                  <span className="text-[9px] uppercase tracking-widest text-gray-400 block">
                    Card Holder
                  </span>
                  <span className="text-xs sm:text-sm font-bold tracking-wider text-white uppercase truncate max-w-[140px] sm:max-w-[180px] block">
                    {user.name || 'CM PIONEER'}
                  </span>
                </div>
                <div>
                  <span className="text-[9px] uppercase tracking-widest text-gray-400 block">
                    Valid Thru
                  </span>
                  <span className="text-xs sm:text-sm font-mono font-bold text-white/85 tabular-nums">
                    •• / ••
                  </span>
                </div>
              </div>

              {/* Network Wordmark / Circles */}
              <div className="flex items-center">
                {cardNetwork === 'VISA' ? (
                  <span className="text-lg sm:text-xl font-black italic tracking-tighter text-white">
                    VISA
                  </span>
                ) : (
                  <div className="flex items-center">
                    <span className="w-6 h-6 rounded-full bg-red-500/90 inline-block" />
                    <span className="w-6 h-6 rounded-full bg-amber-400/90 -ml-2.5 inline-block" />
                  </div>
                )}
              </div>
            </div>
          </div>

          <p className="text-[11px] text-gray-400 mt-3 text-center">
            Preview design · Virtual Card issuance &amp; live spending numbers unlock at launch.
          </p>
        </div>

        {/* Right: Coming Soon Status, Linked Custody & Early Access */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          {/* Linked Balance Box */}
          <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">Linked Custody Reserve</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isKycVerified ? 'KYC Verified' : 'Custody Ready'}</span>
              </span>
            </div>
            <p className="text-2xl sm:text-3xl font-black font-mono text-white tabular-nums">
              ${estimatedUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}{' '}
              <span className="text-xs font-sans font-bold text-gray-400">USD Est.</span>
            </p>
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-white/5 text-xs font-mono tabular-nums">
              <div>
                <span className="text-[10px] text-gray-500 block font-sans">CM Balance</span>
                <span className="font-bold text-[#FFD700]">{formatCurrency(cmBalance)} CM</span>
              </div>
              <div>
                <span className="text-[10px] text-gray-500 block font-sans">USDT Balance</span>
                <span className="font-bold text-emerald-400">${formatCurrency(usdtBalance)} USDT</span>
              </div>
            </div>
          </div>

          {/* Coming Soon Features Roadmap */}
          <div className="p-4 rounded-2xl bg-black/40 border border-amber-500/25 space-y-2.5 text-xs">
            <div className="flex items-center justify-between font-bold text-white">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Card Launch Roadmap</span>
              </span>
              <span className="text-[#FFD700] font-mono text-[11px]">Coming Soon</span>
            </div>
            <div className="space-y-1.5 text-[11px] text-gray-300">
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                  <span>CM &amp; USDT Custody Sync</span>
                </span>
                <span className="text-emerald-400 font-semibold">Ready</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-amber-400" />
                  <span>Virtual Card Activation (VISA / MC)</span>
                </span>
                <span className="text-amber-400 font-semibold">Coming Soon</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-amber-400" />
                  <span>Apple Pay, Google Pay &amp; Global Spend</span>
                </span>
                <span className="text-amber-400 font-semibold">Coming Soon</span>
              </div>
            </div>
          </div>

          {/* Disabled Card Issuance + Notify Me Button */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled
              className="px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-gray-400 text-xs font-bold flex items-center justify-center gap-2 cursor-not-allowed whitespace-nowrap"
            >
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Card Coming Soon</span>
            </button>

            <button
              type="button"
              onClick={handleToggleWaitlist}
              className={`px-4 py-3 rounded-xl text-xs font-black flex items-center justify-center gap-2 transition-all whitespace-nowrap ${
                waitlistJoined
                  ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-300'
                  : 'bg-[#FFD700] text-black hover:brightness-110 active:scale-95'
              }`}
            >
              <Bell className="w-4 h-4" />
              <span>{waitlistJoined ? 'Early Access Joined ✓' : 'Notify Me at Launch'}</span>
            </button>
          </div>

          {/* Quick Wallet Funding Links */}
          <div className="grid grid-cols-3 gap-2">
            {onOpenSend && (
              <button
                type="button"
                onClick={onOpenSend}
                className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Send</span>
              </button>
            )}
            {onOpenReceive && (
              <button
                type="button"
                onClick={onOpenReceive}
                className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5 text-emerald-400" />
                <span>Receive</span>
              </button>
            )}
            {onOpenP2P && (
              <button
                type="button"
                onClick={onOpenP2P}
                className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-amber-400" />
                <span>P2P</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
