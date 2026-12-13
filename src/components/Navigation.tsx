import { NavLink, useLocation } from 'react-router-dom';
import { Home, Zap, Wallet, Users, User, ArrowRightLeft, Gem } from 'lucide-react';
import { cn } from '../lib/utils';

export function Navigation() {
  const location = useLocation();

  const navItems = [
    { to: '/dashboard', icon: Home, label: 'HOME', matchRoot: true },
    { to: '/wallet', icon: Wallet, label: 'WALLET', matchRoot: false },
    { to: '/tasks', icon: Zap, label: 'TASKS', matchRoot: false },
    { to: '/p2p', icon: ArrowRightLeft, label: 'P2P', matchRoot: false },
    { to: '/nfts', icon: Gem, label: 'NFTS', matchRoot: false },
    { to: '/friends', icon: Users, label: 'FRIENDS', matchRoot: false },
    { to: '/profile', icon: User, label: 'PROFILE', matchRoot: false },
  ];

  return (
    <nav className="h-[72px] bg-[#0e0d0a]/95 border border-[#FFD700]/25 rounded-2xl shadow-[0_12px_40px_rgba(0,0,0,0.85)] flex items-center justify-around px-2 sm:px-8 w-full max-w-7xl mx-auto backdrop-blur-md pb-safe">
      {navItems.map((item) => {
        const isHomeRoot = item.matchRoot && (location.pathname === '/' || location.pathname === '/mining');
        return (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) => {
              const active = isActive || isHomeRoot;
              return cn(
                'flex flex-col items-center justify-center px-2.5 py-1.5 rounded-xl transition-all duration-200 shrink-0',
                active
                  ? 'text-[#FFD700] bg-[#FFD700]/10'
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              );
            }}
          >
            {({ isActive }) => {
              const active = isActive || isHomeRoot;
              return (
                <>
                  <item.icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                  <span className="text-[9px] sm:text-[10px] font-black uppercase mt-1 tracking-tight whitespace-nowrap">
                    {item.label}
                  </span>
                </>
              );
            }}
          </NavLink>
        );
      })}
    </nav>
  );
}
