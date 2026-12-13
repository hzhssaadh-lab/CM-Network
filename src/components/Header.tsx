import { useApp } from '../hooks/useAppStore';
import React, { useState, useRef } from 'react';
import { RefreshCw, Home, Wallet } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import cmLogo from '../assets/images/cm_official_logo.jpg';
import { AdminSecretModal } from './AdminSecretModal';

export function Header() {
  const { user, refreshUser } = useApp();
  const location = useLocation();
  const navigate = useNavigate();
  const [clicks, setClicks] = useState(0);
  const [showPrompt, setShowPrompt] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const clickTimeoutRef = useRef<any>(null);

  const isWalletSection = location.pathname.startsWith('/wallet') || location.pathname.startsWith('/p2p');

  const handleAdminClick = () => {
    if (clickTimeoutRef.current) {
      clearTimeout(clickTimeoutRef.current);
    }
    const newClicks = clicks + 1;
    if (newClicks >= 6) {
      setClicks(0);
      setShowPrompt(true);
    } else {
      setClicks(newClicks);
      clickTimeoutRef.current = setTimeout(() => {
        setClicks(0);
      }, 4000);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    await refreshUser();
    setTimeout(() => setIsRefreshing(false), 500);
  };

  return (
    <>
      <AdminSecretModal isOpen={showPrompt} onClose={() => setShowPrompt(false)} />

      <header className="w-full max-w-7xl mx-auto px-2 sm:px-4 pt-4 sm:pt-6 mb-4 flex-shrink-0 space-y-4">
        <div className="flex justify-between items-center gap-4">
          <div className="flex items-center space-x-3 cursor-pointer select-none" onClick={handleAdminClick}>
            <img
              src={cmLogo}
              alt="CM Network Logo"
              className="w-11 h-11 sm:w-12 sm:h-12 rounded-2xl bg-black object-contain border border-[#FFD700]/50 shadow-[0_0_20px_rgba(212,175,55,0.3)]"
            />
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">CM NETWORK</h1>
              <p className="text-[10px] text-[#FFD700] uppercase tracking-[0.24em] font-bold">
                Protocol Active · Phase 2
              </p>
            </div>
          </div>

          <div className="flex items-center space-x-3 sm:space-x-5">
            <div className="text-right hidden sm:block">
              <p className="text-[11px] text-gray-500 uppercase font-bold tracking-wider">Global Price</p>
              <p className="text-[#FFD700] font-mono font-bold text-base tabular-nums">
                $6.00 <span className="text-[11px] text-emerald-400 font-normal ml-1">Live</span>
              </p>
            </div>

            <button
              onClick={handleRefresh}
              disabled={isRefreshing}
              aria-label="Refresh account"
              className="p-2.5 rounded-xl bg-[#11100c] border border-white/10 text-gray-300 hover:text-[#FFD700] hover:border-[#FFD700]/40 transition-colors disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 sm:w-5 sm:h-5 ${isRefreshing ? 'animate-spin text-[#FFD700]' : ''}`} />
            </button>

            {user?.photoURL ? (
              user.photoURL.startsWith('emoji:') ? (
                (() => {
                  const parts = user.photoURL.split(':');
                  const emoji = parts[1] || '🤠';
                  const grad = parts[2] || 'from-yellow-500/20 via-amber-600/10 to-transparent';
                  return (
                    <div
                      onClick={() => navigate('/profile')}
                      className={`w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border border-[#FFD700]/40 flex items-center justify-center bg-gradient-to-br ${grad} overflow-hidden shadow-md relative cursor-pointer`}
                    >
                      <div className="absolute inset-0 bg-black/40 -z-10" />
                      <span className="text-xl drop-shadow-sm select-none">{emoji}</span>
                    </div>
                  );
                })()
              ) : (
                <img
                  onClick={() => navigate('/profile')}
                  src={user.photoURL}
                  alt="Profile"
                  className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border border-[#FFD700]/40 object-cover cursor-pointer"
                />
              )
            ) : (
              <div
                onClick={() => navigate('/profile')}
                className="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl border border-[#FFD700]/30 flex items-center justify-center bg-[#11100c] cursor-pointer"
              >
                <img src={cmLogo} alt="CM Network Logo" className="w-7 h-7 rounded-xl object-contain" />
              </div>
            )}
          </div>
        </div>

        {/* Global Primary 2-Section Switcher: Home (All Features) vs Wallet (Send · Receive · P2P · Virtual Card) */}
        <div className="grid grid-cols-2 gap-2 p-1.5 rounded-2xl bg-[#0e0d0a] border border-white/10">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className={`px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl flex items-center justify-between gap-2 transition-all ${
              !isWalletSection
                ? 'bg-[#FFD700] text-black shadow-md'
                : 'text-gray-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Home className="w-4 h-4 shrink-0" />
              <div className="text-left min-w-0">
                <span className="text-xs sm:text-sm font-black block leading-tight truncate">
                  1. Home Section
                </span>
                <span
                  className={`text-[10px] hidden sm:block truncate ${
                    !isWalletSection ? 'text-black/75 font-semibold' : 'text-gray-400'
                  }`}
                >
                  All Features, Mining, Tasks, NFTs &amp; Network
                </span>
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={() => navigate('/wallet')}
            className={`px-3 sm:px-5 py-2.5 sm:py-3 rounded-xl flex items-center justify-between gap-2 transition-all ${
              isWalletSection
                ? 'bg-[#FFD700] text-black shadow-md'
                : 'text-gray-300 hover:text-white hover:bg-white/5'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Wallet className="w-4 h-4 shrink-0" />
              <div className="text-left min-w-0">
                <span className="text-xs sm:text-sm font-black block leading-tight truncate">
                  2. Wallet Section
                </span>
                <span
                  className={`text-[10px] hidden sm:block truncate ${
                    isWalletSection ? 'text-black/75 font-semibold' : 'text-gray-400'
                  }`}
                >
                  Send · Receive · P2P · Virtual Card
                </span>
              </div>
            </div>
          </button>
        </div>
      </header>
    </>
  );
}
