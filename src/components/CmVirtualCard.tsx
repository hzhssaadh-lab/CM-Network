import React, { useState, useMemo } from 'react';
import {
  CreditCard,
  Eye,
  EyeOff,
  Copy,
  Check,
  Lock,
  Unlock,
  ShieldCheck,
  Clock,
  ArrowRightLeft,
  QrCode,
  Send
} from 'lucide-react';
import { useApp } from '../hooks/useAppStore';
import { formatCurrency } from '../lib/utils';
import toast from 'react-hot-toast';

interface CmVirtualCardProps {
  onOpenSend?: () => void;
  onOpenReceive?: () => void;
  onOpenP2P?: () => void;
}

export function CmVirtualCard({ onOpenSend, onOpenReceive, onOpenP2P }: CmVirtualCardProps) {
  const { user } = useApp();
  const [showDetails, setShowDetails] = useState(false);
  const [copiedCard, setCopiedCard] = useState(false);
  const [cardNetwork, setCardNetwork] = useState<'VISA' | 'MASTERCARD'>('VISA');
  const [isFrozen, setIsFrozen] = useState<boolean>(() => {
    try {
      return localStorage.getItem(`cm_card_frozen_${user?.uid || ''}`) === 'true';
    } catch {
      return false;
    }
  });

  const cardDigits = useMemo(() => {
    const seed = (user?.uid || 'CMNETWORK2026').replace(/[^a-zA-Z0-9]/g, '');
    let numeric = '';
    for (let i = 0; i < seed.length; i++) {
      numeric += String(seed.charCodeAt(i) % 10);
    }
    const padded = (numeric + '4829105736482910').slice(0, 12);
    const prefix = cardNetwork === 'VISA' ? '4532' : '5412';
    const full = `${prefix}${padded}`.slice(0, 16);
    const cvv = ((seed.charCodeAt(0) || 4) * 17 % 900 + 100).toString();
    return {
      full,
      grouped: full.replace(/(\d{4})/g, '$1 ').trim(),
      masked: `${prefix} •••• •••• ${full.slice(-4)}`,
      expiry: '08/29',
      cvv
    };
  }, [user?.uid, cardNetwork]);

  if (!user) return null;

  const isKycVerified = user.kycStatus === 'verified' || user.role === 'admin';
  const cmBalance = user.balance || 0;
  const usdtBalance = user.usdtBalance || 0;
  const estimatedUsd = cmBalance * 5.10 + usdtBalance;

  const handleCopyCard = () => {
    navigator.clipboard.writeText(cardDigits.full);
    setCopiedCard(true);
    toast.success('Virtual card reference copied!');
    setTimeout(() => setCopiedCard(false), 2000);
  };

  const handleToggleFreeze = () => {
    const next = !isFrozen;
    setIsFrozen(next);
    try {
      localStorage.setItem(`cm_card_frozen_${user.uid}`, String(next));
    } catch {
      // ignore storage failure
    }
    toast(next ? 'Virtual card locked' : 'Virtual card unlocked', {
      icon: next ? '🔒' : '🔓'
    });
  };

  return (
    <div className="bg-[#0f0e0c] border border-[#FFD700]/30 rounded-3xl p-6 sm:p-8 space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-5">
        <div>
          <p className="text-xs font-semibold text-[#FFD700] tracking-wide">
            CM Network Virtual Card · Coming Soon for Global Spend
          </p>
          <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">
            CM Platinum Virtual Card
          </h2>
          <p className="text-xs text-gray-400 mt-0.5">
            Spend-ready virtual card linked directly to your CM Coin &amp; USDT custody balance.
          </p>
        </div>

        {/* Network Switcher */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-black/70 border border-white/10 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setCardNetwork('VISA')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              cardNetwork === 'VISA' ? 'bg-[#FFD700] text-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            CM Visa
          </button>
          <button
            type="button"
            onClick={() => setCardNetwork('MASTERCARD')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap shrink-0 ${
              cardNetwork === 'MASTERCARD' ? 'bg-[#FFD700] text-black' : 'text-gray-400 hover:text-white'
            }`}
          >
            CM Mastercard
          </button>
        </div>
      </div>

      {/* Main Split: Card Visual + Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Card Preview */}
        <div className="lg:col-span-7 flex flex-col justify-between">
          <div
            className={`relative rounded-3xl p-6 sm:p-7 border transition-all overflow-hidden min-h-[225px] flex flex-col justify-between ${
              isFrozen
                ? 'bg-gradient-to-br from-[#16181c] via-[#0e1013] to-[#08090b] border-blue-400/30 opacity-90'
                : 'bg-gradient-to-br from-[#231d0e] via-[#12100a] to-[#070705] border-[#FFD700]/50 shadow-[0_18px_45px_rgba(0,0,0,0.75)]'
            }`}
          >
            <div className="absolute -top-20 -right-16 w-60 h-60 rounded-full bg-[#FFD700]/10 blur-3xl pointer-events-none" />

            {/* Top Row */}
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-[#FFD700]/15 border border-[#FFD700]/40 flex items-center justify-center text-[#FFD700]">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <span className="text-sm font-black text-white tracking-tight block">CM NETWORK</span>
                  <span className="text-[11px] text-gray-400">
                    {isFrozen ? 'Card Locked' : 'Virtual Platinum · Spending Soon'}
                  </span>
                </div>
              </div>

              <div className="text-right">
                <span className="text-sm font-black tracking-widest text-[#FFD700] font-mono">
                  {cardNetwork === 'VISA' ? 'VISA' : 'MC'}
                </span>
              </div>
            </div>

            {/* Card Number */}
            <div className="my-5 relative z-10">
              <span className="text-[11px] text-gray-400 block mb-1">Virtual Card Number</span>
              <div className="flex items-center justify-between gap-3">
                <p className="text-lg sm:text-2xl font-mono font-bold tracking-wider text-white tabular-nums">
                  {showDetails ? cardDigits.grouped : cardDigits.masked}
                </p>
                <button
                  type="button"
                  onClick={handleCopyCard}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 hover:text-[#FFD700] transition-colors shrink-0"
                  title="Copy Card Number"
                >
                  {copiedCard ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {/* Cardholder + Expiry + CVV */}
            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/10 relative z-10 text-xs">
              <div>
                <span className="text-[10px] text-gray-400 block">Card Holder</span>
                <span className="font-bold text-white truncate block">
                  {(user.name || 'CM Member').toUpperCase()}
                </span>
              </div>
              <div>
                <span className="text-[10px] text-gray-400 block">Expires</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {showDetails ? cardDigits.expiry : '••/••'}
                </span>
              </div>
              <div className="text-right">
                <span className="text-[10px] text-gray-400 block">CVV</span>
                <span className="font-mono font-bold text-white tabular-nums">
                  {showDetails ? cardDigits.cvv : '•••'}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Linked Balance & Card Actions */}
        <div className="lg:col-span-5 flex flex-col justify-between gap-4">
          <div className="p-5 rounded-2xl bg-black/60 border border-white/10 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="text-gray-400">Linked Custody Value</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>{isKycVerified ? 'KYC Verified' : 'Custody Synced'}</span>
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
                <span className="text-[10px] text-gray-500 block font-sans">USDT Reserves</span>
                <span className="font-bold text-emerald-400">${formatCurrency(usdtBalance)} USDT</span>
              </div>
            </div>
          </div>

          {/* Interactive Card Controls */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setShowDetails(prev => !prev)}
              className="px-4 py-3 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap"
            >
              {showDetails ? <EyeOff className="w-4 h-4 text-[#FFD700]" /> : <Eye className="w-4 h-4 text-[#FFD700]" />}
              <span>{showDetails ? 'Hide Details' : 'Show Details'}</span>
            </button>

            <button
              type="button"
              onClick={handleToggleFreeze}
              className={`px-4 py-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-colors whitespace-nowrap ${
                isFrozen
                  ? 'bg-blue-500/15 border-blue-500/40 text-blue-300 hover:bg-blue-500/25'
                  : 'bg-white/5 hover:bg-white/10 border-white/10 text-white'
              }`}
            >
              {isFrozen ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4 text-amber-400" />}
              <span>{isFrozen ? 'Unlock Card' : 'Lock Card'}</span>
            </button>
          </div>

          {/* Quick Funding Shortcuts */}
          <div className="grid grid-cols-3 gap-2">
            {onOpenSend && (
              <button
                type="button"
                onClick={onOpenSend}
                className="px-3 py-2.5 rounded-xl bg-[#FFD700] text-black text-xs font-black flex items-center justify-center gap-1.5 hover:brightness-110 transition-all whitespace-nowrap"
              >
                <Send className="w-3.5 h-3.5" />
                <span>Send</span>
              </button>
            )}
            {onOpenReceive && (
              <button
                type="button"
                onClick={onOpenReceive}
                className="px-3 py-2.5 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/30 text-emerald-300 text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>Receive</span>
              </button>
            )}
            {onOpenP2P && (
              <button
                type="button"
                onClick={onOpenP2P}
                className="px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <ArrowRightLeft className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>P2P</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Coming Soon Spend Activation Notice */}
      <div className="p-4 rounded-2xl bg-black/50 border border-amber-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start sm:items-center gap-3">
          <Clock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5 sm:mt-0" />
          <p className="text-xs text-gray-300">
            Online merchant spending and Apple/Google Pay provisioning are launching in the next release. Your CM &amp; USDT balances remain ready.
          </p>
        </div>
        <span className="text-xs font-mono font-bold text-amber-400 whitespace-nowrap shrink-0">
          Spend Activation: Coming Soon
        </span>
      </div>
    </div>
  );
}
