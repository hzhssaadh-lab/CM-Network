import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useApp } from '../hooks/useAppStore';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { formatCurrency } from '../lib/utils';
import { supabase } from '../lib/supabase';
import {
  CheckCircle2,
  Coins,
  Wallet as WalletIcon,
  Users,
  Send,
  QrCode,
  History as HistoryIcon,
  Copy,
  Check,
  TrendingUp,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
  ArrowDownLeft,
  ArrowUpRight,
  RefreshCw,
  Clock,
  Lock,
  ArrowRightLeft,
  CreditCard,
  Home,
  PlusCircle
} from 'lucide-react';
import toast from 'react-hot-toast';
import confetti from 'canvas-confetti';
import { PremiumReceiveQr } from '../components/PremiumReceiveQr';
import { CmVirtualCard } from '../components/CmVirtualCard';
import { CmPriceChart } from '../components/CmPriceChart';

type WalletTab = 'send' | 'receive' | 'p2p' | 'card' | 'history';

export function Wallet() {
  const { user, sendCryptoTransfer } = useApp();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const initialTab = (searchParams.get('tab') as WalletTab) || 'send';
  const [activeTab, setActiveTab] = useState<WalletTab>(
    ['send', 'receive', 'p2p', 'card', 'history'].includes(initialTab) ? initialTab : 'send'
  );

  // Send Form State
  const [recipient, setRecipient] = useState('');
  const [amount, setAmount] = useState('');
  const [isSending, setIsSending] = useState(false);

  // P2P Orderbook Tab inside Wallet
  const [p2pSide, setP2pSide] = useState<'buy' | 'sell'>('buy');
  const [orders] = useState([
    { id: 'p2p-101', seller: 'Node_Validator_Alpha', cmAmount: 50, priceUsdt: 5.20, minLimit: 10, maxLimit: 50, payment: 'Binance Pay / USDT' },
    { id: 'p2p-102', seller: 'Genesis_Node_07', cmAmount: 120, priceUsdt: 5.15, minLimit: 20, maxLimit: 120, payment: 'USDT TRC20 / BEP20' },
    { id: 'p2p-103', seller: 'CM_Whale_Node', cmAmount: 300, priceUsdt: 5.25, minLimit: 50, maxLimit: 300, payment: 'USDT / Bank' },
    { id: 'p2p-104', seller: 'CryptoMiner_Node_9', cmAmount: 85, priceUsdt: 5.18, minLimit: 15, maxLimit: 85, payment: 'USDT BEP20' },
  ]);

  // Copy State
  const [copiedAddress, setCopiedAddress] = useState(false);

  // Database & Local CM Transaction History
  const [dbTransactions, setDbTransactions] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'sent' | 'received'>('all');
  const [copiedTxId, setCopiedTxId] = useState<string | null>(null);

  useEffect(() => {
    const paramTab = searchParams.get('tab') as WalletTab | null;
    if (paramTab && ['send', 'receive', 'p2p', 'card', 'history'].includes(paramTab)) {
      setActiveTab(paramTab);
    }
  }, [searchParams]);

  // Fetch transfer logs from Supabase database
  const fetchTransferHistory = useCallback(async () => {
    if (!user?.uid) return;
    setLoadingHistory(true);
    try {
      const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .or(`senderUid.eq.${user.uid},receiverUid.eq.${user.uid}`)
        .order('timestamp', { ascending: false })
        .limit(100);

      if (!error && Array.isArray(data)) {
        setDbTransactions(data);
      }
    } catch (err) {
      console.warn('Error fetching transactions from database:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, [user?.uid]);

  useEffect(() => {
    fetchTransferHistory();
  }, [fetchTransferHistory, activeTab]);

  // Retrieve cached local transfers
  const localTransactions: any[] = useMemo(() => {
    if (!user?.uid) return [];
    try {
      return JSON.parse(localStorage.getItem(`cm_tx_${user.uid}`) || '[]');
    } catch {
      return [];
    }
  }, [user?.uid]);

  // Filter exclusively CM token sends and receives, strictly chronological
  const cmTransfers = useMemo(() => {
    if (!user?.uid) return [];
    const rawList: Array<{
      id: string;
      direction: 'sent' | 'received';
      amount: number;
      asset: string;
      counterparty: string;
      timestamp: number;
      status: string;
      hash: string;
      description?: string;
    }> = [];
    const seenIds = new Set<string>();

    for (const tx of dbTransactions) {
      const type = (tx.type || '').toLowerCase();
      const isSend = type === 'transfer_sent' || (type === 'send' && tx.senderUid === user.uid);
      const isReceive = type === 'transfer_received' || (type === 'receive' && tx.receiverUid === user.uid);

      if (!isSend && !isReceive) continue;

      const direction: 'sent' | 'received' = isSend ? 'sent' : 'received';
      const rawAmount = Math.abs(Number(tx.amount || 0));
      if (rawAmount <= 0) continue;

      const id = tx.id || `db_${tx.timestamp}_${direction}_${rawAmount}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const timestamp = typeof tx.timestamp === 'number'
        ? tx.timestamp
        : new Date(tx.timestamp || tx.created_at || Date.now()).getTime();

      let counterparty = '';
      if (direction === 'sent') {
        counterparty = tx.receiverUid ? `UID: ${tx.receiverUid}` : (tx.description?.replace(/Sent .* to /, '') || 'Recipient');
      } else {
        counterparty = tx.senderUid ? `UID: ${tx.senderUid}` : (tx.description?.replace(/Received .* from /, '') || 'Sender');
      }

      rawList.push({
        id,
        direction,
        amount: rawAmount,
        asset: 'CM',
        counterparty,
        timestamp: isNaN(timestamp) ? Date.now() : timestamp,
        status: tx.status || 'Completed',
        hash: tx.hash || `0x${id.replace(/[^a-fA-F0-9]/g, '').padEnd(32, 'a71b').substring(0, 32)}`,
        description: tx.description
      });
    }

    for (const tx of localTransactions) {
      const type = (tx.type || '').toLowerCase();
      const isSend = type === 'send' || type === 'transfer_sent';
      const isReceive = type === 'receive' || type === 'transfer_received';

      if (!isSend && !isReceive) continue;
      if (tx.asset && tx.asset !== 'CM') continue;

      const direction: 'sent' | 'received' = isSend ? 'sent' : 'received';
      const rawAmount = Math.abs(Number(tx.amount || 0));
      if (rawAmount <= 0) continue;

      const id = tx.id || `loc_${tx.timestamp}_${direction}_${rawAmount}`;
      if (seenIds.has(id)) continue;
      seenIds.add(id);

      const timestamp = typeof tx.timestamp === 'number'
        ? tx.timestamp
        : new Date(tx.timestamp || Date.now()).getTime();

      rawList.push({
        id,
        direction,
        amount: rawAmount,
        asset: 'CM',
        counterparty: tx.recipient || (direction === 'sent' ? 'Recipient' : 'Sender'),
        timestamp: isNaN(timestamp) ? Date.now() : timestamp,
        status: tx.status || 'Completed',
        hash: tx.hash || `0x${id.replace(/[^a-fA-F0-9]/g, '').padEnd(32, 'a71b').substring(0, 32)}`,
        description: tx.description
      });
    }

    return rawList.sort((a, b) => b.timestamp - a.timestamp);
  }, [dbTransactions, localTransactions, user?.uid]);

  const filteredTransfers = useMemo(() => {
    if (historyFilter === 'all') return cmTransfers;
    return cmTransfers.filter(t => t.direction === historyFilter);
  }, [cmTransfers, historyFilter]);

  const totalReceived = useMemo(() => {
    return cmTransfers.filter(t => t.direction === 'received').reduce((sum, t) => sum + t.amount, 0);
  }, [cmTransfers]);

  const totalSent = useMemo(() => {
    return cmTransfers.filter(t => t.direction === 'sent').reduce((sum, t) => sum + t.amount, 0);
  }, [cmTransfers]);

  const currentBalance = user?.balance || 0;
  const usdtBalance = user?.usdtBalance || 0;
  const referralCount = user?.referralCount || 0;
  const referralCode = user?.referralCode || user?.uid?.substring(0, 8).toUpperCase() || 'CMNETWORK';
  const walletAddress = user?.walletAddress || `0x${user?.uid?.replace(/[^a-fA-F0-9]/g, '').padEnd(40, '7a9c').substring(0, 40)}`;

  const sentThisMonth = useMemo(() => {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
    return cmTransfers
      .filter(t => t.direction === 'sent' && t.timestamp >= startOfMonth)
      .reduce((sum, t) => sum + t.amount, 0);
  }, [cmTransfers]);

  const maxMonthlyAllowed = useMemo(() => {
    return Number((currentBalance * 0.10).toFixed(4));
  }, [currentBalance]);

  const remainingMonthlyQuota = useMemo(() => {
    return Math.max(0, Number((maxMonthlyAllowed - sentThisMonth).toFixed(4)));
  }, [maxMonthlyAllowed, sentThisMonth]);

  if (!user) return null;

  const isKycVerified = user.kycStatus === 'verified' || user.role === 'admin';
  const hasNode = user.nodeStatus === 'approved';

  const handleTabChange = (tab: WalletTab) => {
    setActiveTab(tab);
    setSearchParams({ tab }, { replace: true });
  };

  const handleCopyAddress = () => {
    navigator.clipboard.writeText(walletAddress);
    setCopiedAddress(true);
    toast.success('Wallet address copied!', { icon: '📋' });
    setTimeout(() => setCopiedAddress(false), 2000);
  };

  const handleCopyTxHash = (hash: string, id: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedTxId(id);
    toast.success('Transaction Hash Copied!', { icon: '📋' });
    setTimeout(() => setCopiedTxId(null), 2000);
  };

  const handleSendSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isKycVerified) {
      toast.error('KYC Verification Required before sending funds!', { icon: '🛡️' });
      navigate('/kyc');
      return;
    }

    if (!sendCryptoTransfer) return;
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error('Please enter a valid amount.');
      return;
    }

    if (user.role !== 'admin' && numAmount > remainingMonthlyQuota + 0.0001) {
      if (remainingMonthlyQuota <= 0) {
        toast.error(`Monthly limit reached: You have already sent ${sentThisMonth.toFixed(2)} CM this month (Max 10% limit: ${maxMonthlyAllowed.toFixed(2)} CM).`, {
          icon: '⚠️'
        });
      } else {
        toast.error(`Monthly Transfer Limit: You can only send up to 10% of your CM balance in one month. Remaining quota: ${remainingMonthlyQuota.toFixed(2)} CM!`, {
          icon: '⚠️'
        });
      }
      return;
    }

    setIsSending(true);
    const res = await sendCryptoTransfer(recipient, numAmount, 'CM');
    setIsSending(false);

    if (res.success) {
      confetti({ particleCount: 50, spread: 60 });
      toast.success(res.message, { icon: '🚀' });
      setAmount('');
      setRecipient('');
      fetchTransferHistory();
      handleTabChange('history');
    } else {
      toast.error(res.message);
    }
  };

  return (
    <div className="w-full max-w-5xl mx-auto animate-in fade-in duration-500 pb-16 space-y-6">

      {/* Two-Section Architecture Bar: Home (All Features) vs Wallet (Send, Receive, P2P, Virtual Card) */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-2 rounded-2xl bg-[#0e0d0a] border border-white/10">
        <div className="flex items-center gap-1.5 flex-1">
          <button
            type="button"
            onClick={() => navigate('/dashboard')}
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-bold text-gray-300 hover:text-white hover:bg-white/5 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <Home className="w-4 h-4 text-gray-400" />
            <span>Home (All Features)</span>
          </button>
          <button
            type="button"
            className="flex-1 sm:flex-initial px-4 py-2.5 rounded-xl text-xs font-black bg-[#FFD700] text-black shadow-md flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <WalletIcon className="w-4 h-4" />
            <span>Wallet Hub</span>
          </button>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-3 px-3 py-1 text-xs text-gray-400">
          <span>Send · Receive · P2P · Virtual Card</span>
        </div>
      </div>

      {/* Redesigned Sleek Custody Portfolio Header */}
      <div className="bg-gradient-to-br from-[#17140d] via-[#0f0e0b] to-[#080806] border border-[#FFD700]/35 rounded-3xl p-6 sm:p-8 relative overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#FFD700] tracking-wide">
              CM Network Custody · {isKycVerified ? 'KYC Verified' : 'KYC Required for Transfers'}
            </p>
            <h1 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              CM Asset Wallet &amp; Card Hub
            </h1>
            <p className="text-gray-400 text-xs sm:text-sm max-w-xl">
              Manage your CM Coins, USDT reserves, peer-to-peer escrow trading, and CM Network Virtual Card in one unified workspace.
            </p>
          </div>

          {/* Quick Wallet Address Copy */}
          <div className="p-4 rounded-2xl bg-black/60 border border-white/10 min-w-0 lg:min-w-[290px] space-y-2">
            <div className="flex items-center justify-between text-xs text-gray-400">
              <span>Your Wallet Address</span>
              <button
                type="button"
                onClick={handleCopyAddress}
                className="text-[#FFD700] hover:underline font-semibold flex items-center gap-1"
              >
                {copiedAddress ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedAddress ? 'Copied' : 'Copy'}</span>
              </button>
            </div>
            <p className="text-xs font-mono text-white truncate">
              {walletAddress}
            </p>
          </div>
        </div>
      </div>

      {/* KYC Warning Banner if Not Verified */}
      {!isKycVerified && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/40 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h4 className="text-sm font-black text-amber-300">Identity Verification (KYC) Required</h4>
              <p className="text-xs text-amber-200/80 mt-0.5">
                Outgoing asset transfers require a verified KYC status. Your existing balances remain 100% protected.
              </p>
            </div>
          </div>
          <button
            onClick={() => navigate('/kyc')}
            className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#FFD700] text-black font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all shrink-0 flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <span>View KYC Status</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Top 3 Metric Cards: Total Coins, USDT, and Total Referrals (Preserved All Old Data) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Total CM Coins */}
        <div className="bg-[#100f0b] border border-[#FFD700]/35 rounded-3xl p-6 hover:border-[#FFD700]/70 transition-colors">
          <div className="flex justify-between items-center mb-3">
            <span className="text-gray-400 text-xs font-semibold flex items-center gap-1.5">
              <Coins className="w-4 h-4 text-[#FFD700]" /> Total CM Coins
            </span>
            <span className="text-[11px] font-mono text-[#FFD700]">CM Chain</span>
          </div>
          <h3 className="text-3xl font-black text-white font-mono tracking-tight tabular-nums">
            {formatCurrency(currentBalance)} <span className="text-base text-[#FFD700] font-sans">CM</span>
          </h3>
          <p className="text-emerald-400 font-mono text-xs mt-1.5 flex items-center gap-1 font-bold tabular-nums">
            <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
            ≈ ${(currentBalance * 5.10).toLocaleString('en-US', { minimumFractionDigits: 2 })} USD
          </p>
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
            <span>Yield: 0.50 CM / 12h</span>
            <span className="text-emerald-400 font-semibold">Live</span>
          </div>
        </div>

        {/* USDT Balance */}
        <div className="bg-[#0d140e] border border-emerald-500/35 rounded-3xl p-6 hover:border-emerald-500/70 transition-colors">
          <div className="flex justify-between items-center mb-3">
            <span className="text-gray-400 text-xs font-semibold flex items-center gap-1.5">
              <WalletIcon className="w-4 h-4 text-emerald-400" /> USDT Balance
            </span>
            <span className="text-[11px] font-mono text-emerald-400">Stable</span>
          </div>
          <h3 className="text-3xl font-black text-emerald-400 font-mono tracking-tight tabular-nums">
            ${formatCurrency(usdtBalance)} <span className="text-xs font-bold text-gray-400 font-sans">USDT</span>
          </h3>
          <p className="text-gray-400 text-xs mt-1.5">
            Tether USD Reserves
          </p>
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
            <span>Withdrawals</span>
            <span className="text-amber-400 font-semibold flex items-center gap-1">
              <Clock className="w-3 h-3" /> Coming Soon
            </span>
          </div>
        </div>

        {/* Total Referrals */}
        <div className="bg-[#0b0e14] border border-blue-500/35 rounded-3xl p-6 hover:border-blue-500/70 transition-colors">
          <div className="flex justify-between items-center mb-3">
            <span className="text-gray-400 text-xs font-semibold flex items-center gap-1.5">
              <Users className="w-4 h-4 text-blue-400" /> Total Referrals
            </span>
            <span className="text-[11px] font-mono text-blue-400">Network</span>
          </div>
          <h3 className="text-3xl font-black text-white font-mono tracking-tight tabular-nums">
            {referralCount} <span className="text-base text-blue-400 font-sans">Friends</span>
          </h3>
          <p className="text-gray-400 text-xs mt-1.5 font-mono">
            Code: <strong className="text-white">{referralCode}</strong>
          </p>
          <div className="mt-4 pt-3 border-t border-white/5 flex items-center justify-between text-xs text-gray-400">
            <span>Multiplier</span>
            <span className="text-blue-400 font-semibold">Active</span>
          </div>
        </div>
      </div>

      {/* Contract Address Notice Card */}
      <div className="p-4 rounded-2xl bg-[#100f0b] border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/30 text-amber-400 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-xs sm:text-sm font-black text-white">
              CM Token Contract Address · <span className="text-amber-400">Coming Soon</span>
            </h4>
            <p className="text-[11px] text-gray-400 mt-0.5">
              Official BEP-20 smart contract address will be published here upon audit completion.
            </p>
          </div>
        </div>
        <span className="text-xs font-mono font-bold text-amber-400 shrink-0">Coming Soon</span>
      </div>

      {/* Main Wallet Section Tabs: Send, Receive, P2P, Virtual Card, History */}
      <div className="flex bg-black/70 p-1.5 rounded-2xl border border-white/10 gap-1.5 overflow-x-auto scrollbar-hide">
        <button
          onClick={() => handleTabChange('send')}
          className={`flex-1 min-w-max py-3 px-4 text-xs font-black tracking-wider uppercase rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'send' ? 'bg-[#FFD700] text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <Send className="w-4 h-4" />
          <span>Send</span>
          {!isKycVerified && <Lock className="w-3 h-3 text-amber-500" />}
        </button>

        <button
          onClick={() => handleTabChange('receive')}
          className={`flex-1 min-w-max py-3 px-4 text-xs font-black tracking-wider uppercase rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'receive' ? 'bg-[#FFD700] text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <QrCode className="w-4 h-4" />
          <span>Receive</span>
        </button>

        <button
          onClick={() => handleTabChange('p2p')}
          className={`flex-1 min-w-max py-3 px-4 text-xs font-black tracking-wider uppercase rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'p2p' ? 'bg-[#FFD700] text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <ArrowRightLeft className="w-4 h-4" />
          <span>P2P</span>
        </button>

        <button
          onClick={() => handleTabChange('card')}
          className={`flex-1 min-w-max py-3 px-4 text-xs font-black tracking-wider uppercase rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'card' ? 'bg-[#FFD700] text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <CreditCard className="w-4 h-4" />
          <span>Virtual Card</span>
        </button>

        <button
          onClick={() => handleTabChange('history')}
          className={`flex-1 min-w-max py-3 px-4 text-xs font-black tracking-wider uppercase rounded-xl transition-all flex items-center justify-center gap-2 whitespace-nowrap shrink-0 ${
            activeTab === 'history' ? 'bg-[#FFD700] text-black shadow-md' : 'text-gray-400 hover:text-white'
          }`}
        >
          <HistoryIcon className="w-4 h-4" />
          <span>History</span>
        </button>
      </div>

      {/* TAB 1: SEND ASSETS FORM (CM COIN ONLY) */}
      {activeTab === 'send' && (
        <div className="bg-[#11100d] border border-[#FFD700]/30 rounded-3xl p-6 sm:p-8 space-y-6">
          <div>
            <h2 className="text-xl font-black text-white">Send CM Coins</h2>
            <p className="text-xs text-gray-400 mt-0.5">
              Send CM Coins to any CM Network wallet address, recipient UID, or registered email with instant settlement.
            </p>
          </div>

          <form onSubmit={handleSendSubmit} className="space-y-4 max-w-xl">
            {/* Asset Display */}
            <div>
              <label className="text-xs font-semibold text-gray-400 block mb-1.5">Asset</label>
              <div className="p-3.5 rounded-2xl border border-[#FFD700]/60 bg-[#FFD700]/10 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#FFD700] to-amber-500 text-black font-black flex items-center justify-center text-xs">
                    CM
                  </div>
                  <div>
                    <span className="text-xs font-black text-white block">CM Coin (BEP-20)</span>
                    <span className="text-[11px] text-gray-400">CM Smart Chain</span>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-[10px] text-gray-400 block">Available Balance</span>
                  <span className="text-xs font-mono text-[#FFD700] font-black tabular-nums">
                    {formatCurrency(currentBalance)} CM
                  </span>
                </div>
              </div>
            </div>

            {/* Recipient Address */}
            <div>
              <label className="text-xs font-semibold text-gray-400 block mb-1.5">
                Recipient Wallet Address, UID, or Email
              </label>
              <input
                type="text"
                required
                placeholder="0x... or CM User UID / registered email"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                className="w-full px-4 py-3 rounded-xl bg-black/60 border border-white/15 text-white text-xs font-mono focus:border-[#FFD700] focus:outline-none"
              />
            </div>

            {/* Amount */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label className="text-xs font-semibold text-gray-400">Amount to Send</label>
                <button
                  type="button"
                  onClick={() => setAmount(remainingMonthlyQuota.toFixed(2))}
                  className="text-xs font-bold text-[#FFD700] hover:underline"
                >
                  Use Monthly Quota ({remainingMonthlyQuota.toFixed(2)} CM)
                </button>
              </div>
              <input
                type="number"
                step="0.01"
                required
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-4 py-3.5 rounded-xl bg-black/60 border border-white/15 text-white text-lg font-mono focus:border-[#FFD700] focus:outline-none font-bold tabular-nums"
              />
              <div className="text-xs text-amber-300 font-medium mt-2 space-y-2 bg-amber-500/10 border border-amber-500/20 p-3 rounded-xl">
                <div className="flex items-center justify-between font-semibold">
                  <span>Monthly Transfer Policy</span>
                  <span className="text-white font-mono">Max 10% in 1 Month</span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center pt-1.5 border-t border-white/10 font-mono text-[11px] tabular-nums">
                  <div className="bg-black/40 p-2 rounded-lg">
                    <span className="text-gray-400 block text-[10px]">10% Limit</span>
                    <span className="text-white font-bold">{maxMonthlyAllowed.toFixed(2)} CM</span>
                  </div>
                  <div className="bg-black/40 p-2 rounded-lg">
                    <span className="text-gray-400 block text-[10px]">Sent This Mo.</span>
                    <span className="text-amber-300 font-bold">{sentThisMonth.toFixed(2)} CM</span>
                  </div>
                  <div className="bg-emerald-500/10 border border-emerald-500/30 p-2 rounded-lg">
                    <span className="text-emerald-400 block text-[10px]">Remaining</span>
                    <span className="text-emerald-400 font-bold">{remainingMonthlyQuota.toFixed(2)} CM</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Fee summary */}
            <div className="p-3.5 rounded-2xl bg-white/[0.02] border border-white/10 flex items-center justify-between text-xs text-gray-400">
              <span>Network Transfer Fee</span>
              <span className="text-emerald-400 font-bold font-mono">0.00 CM (Zero Fee)</span>
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="w-full py-4 rounded-xl bg-[#FFD700] text-black font-black text-xs uppercase tracking-wider hover:brightness-110 active:scale-95 transition-all"
            >
              {isSending ? 'Broadcasting Transfer...' : 'Send CM Coins Instantly'}
            </button>
          </form>
        </div>
      )}

      {/* TAB 2: RECEIVE ASSETS & QR CODE */}
      {activeTab === 'receive' && (
        <div className="bg-[#0f0e0b] border border-[#FFD700]/40 rounded-3xl p-6 sm:p-10 text-center space-y-6">
          <div className="max-w-md mx-auto space-y-1">
            <p className="text-xs font-semibold text-[#FFD700]">Official CM Deposit Gateway</p>
            <h2 className="text-2xl font-black text-white tracking-tight">Receive CM Coins</h2>
            <p className="text-xs text-gray-400">
              Scan with any Web3 wallet or receive via your CM User UID with zero network fees.
            </p>
          </div>

          <div className="space-y-4">
            <PremiumReceiveQr walletAddress={walletAddress} />

            {/* CM User UID Sharing Card */}
            <div className="max-w-sm mx-auto p-3.5 rounded-2xl bg-black/70 border border-[#FFD700]/30 flex items-center justify-between text-left gap-3">
              <div className="min-w-0">
                <span className="text-[10px] text-gray-400 font-semibold block">
                  Your CM User UID (Fast Receive)
                </span>
                <span className="text-xs font-mono text-white font-bold break-all">
                  {user.uid}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard.writeText(user.uid);
                  toast.success('User UID copied!', { icon: '📋' });
                }}
                className="px-3 py-1.5 rounded-xl bg-[#FFD700]/15 border border-[#FFD700]/40 text-[#FFD700] text-xs font-bold hover:bg-[#FFD700]/25 transition-all whitespace-nowrap shrink-0"
              >
                Copy UID
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: P2P ESCROW TRADING DESK */}
      {activeTab === 'p2p' && (
        <div className="space-y-6">
          <div className="bg-[#11100d] border border-[#FFD700]/30 rounded-3xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-5">
              <div>
                <p className="text-xs font-semibold text-[#FFD700]">
                  Decentralized Escrow Marketplace · {hasNode ? 'Node Operator Verified' : 'Invited Only'}
                </p>
                <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">
                  CM Peer-to-Peer (P2P) Desk
                </h2>
                <p className="text-xs text-gray-400 mt-0.5">
                  Exchange CM Coins and USDT directly with verified CM Node Operators.
                </p>
              </div>
              <button
                type="button"
                onClick={() => navigate('/p2p')}
                className="px-4 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap self-start sm:self-auto"
              >
                <span>Open Full P2P View</span>
                <ArrowRight className="w-3.5 h-3.5 text-[#FFD700]" />
              </button>
            </div>

            <CmPriceChart />

            {!hasNode ? (
              <div className="p-6 sm:p-8 rounded-2xl bg-black/60 border border-amber-500/35 text-center space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-amber-500/15 border border-amber-500/40 text-[#FFD700] flex items-center justify-center mx-auto">
                  <Lock className="w-7 h-7" />
                </div>
                <div className="space-y-1 max-w-lg mx-auto">
                  <h3 className="text-lg sm:text-xl font-black text-white">
                    P2P Trading is Currently Invited Only
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-300">
                    During the 3-month Phase 2 exclusive window, P2P Escrow is active for verified CM Node Operators (140+ direct verified referrals).
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate('/profile')}
                    className="px-5 py-2.5 rounded-xl bg-[#FFD700] text-black text-xs font-black uppercase tracking-wider hover:brightness-110 transition-all"
                  >
                    View Node Criteria
                  </button>
                  <button
                    type="button"
                    onClick={() => navigate('/kyc')}
                    className="px-5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-white text-xs font-bold transition-colors"
                  >
                    View KYC Status
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5 p-1 bg-black/60 border border-white/10 rounded-xl self-start">
                    <button
                      type="button"
                      onClick={() => setP2pSide('buy')}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors ${
                        p2pSide === 'buy' ? 'bg-[#FFD700] text-black' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Buy CM Coins
                    </button>
                    <button
                      type="button"
                      onClick={() => setP2pSide('sell')}
                      className={`px-4 py-2 rounded-lg text-xs font-black uppercase tracking-wider transition-colors ${
                        p2pSide === 'sell' ? 'bg-[#FFD700] text-black' : 'text-gray-400 hover:text-white'
                      }`}
                    >
                      Sell CM Coins
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => toast.success('Order placement enabled for Node Operators!', { icon: '⚡' })}
                    className="px-4 py-2.5 rounded-xl bg-emerald-500 text-black font-black text-xs uppercase tracking-wider flex items-center gap-1.5 hover:brightness-110 self-start sm:self-auto"
                  >
                    <PlusCircle className="w-4 h-4" />
                    <span>Post P2P Offer</span>
                  </button>
                </div>

                <div className="space-y-3">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="p-4 sm:p-5 rounded-2xl bg-black/50 border border-white/10 hover:border-[#FFD700]/45 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-white text-sm">{order.seller}</span>
                          <span className="text-[11px] font-semibold text-emerald-400">· Node Verified</span>
                        </div>
                        <p className="text-xs text-gray-400">
                          Payment: <span className="text-gray-200">{order.payment}</span> · Limit:{' '}
                          <span className="font-mono tabular-nums">{order.minLimit}–{order.maxLimit} CM</span>
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-5">
                        <div className="text-left sm:text-right">
                          <span className="text-[11px] text-gray-400 block">Unit Price</span>
                          <p className="text-lg font-mono font-black text-emerald-400 tabular-nums">
                            ${order.priceUsdt.toFixed(2)} <span className="text-xs text-gray-400 font-sans">USDT</span>
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => toast.success(`Escrow initialized with ${order.seller}!`, { icon: '🤝' })}
                          className="px-5 py-2.5 rounded-xl bg-[#FFD700] text-black font-black text-xs uppercase tracking-wider hover:brightness-110 transition-all whitespace-nowrap"
                        >
                          {p2pSide === 'buy' ? 'Buy CM' : 'Sell CM'}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: CM NETWORK VIRTUAL CARD */}
      {activeTab === 'card' && (
        <CmVirtualCard
          onOpenSend={() => handleTabChange('send')}
          onOpenReceive={() => handleTabChange('receive')}
          onOpenP2P={() => handleTabChange('p2p')}
        />
      )}

      {/* TAB 5: DEDICATED CM TOKEN TRANSACTION HISTORY */}
      {activeTab === 'history' && (
        <div className="bg-[#11100d] border border-[#FFD700]/30 rounded-3xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-white/5 pb-5">
            <div>
              <p className="text-xs font-semibold text-[#FFD700]">
                CM Token Ledger · {cmTransfers.length} {cmTransfers.length === 1 ? 'Transfer' : 'Transfers'}
              </p>
              <h2 className="text-xl sm:text-2xl font-black text-white tracking-tight mt-1">
                Transaction History
              </h2>
              <p className="text-xs text-gray-400 mt-0.5">
                Real-time chronological database logs of CM token sends and receives.
              </p>
            </div>

            <button
              type="button"
              onClick={() => fetchTransferHistory()}
              disabled={loadingHistory}
              className="px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#FFD700]/40 text-gray-300 hover:text-[#FFD700] text-xs font-bold transition-all flex items-center gap-2 disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loadingHistory ? 'animate-spin text-[#FFD700]' : ''}`} />
              <span>{loadingHistory ? 'Refreshing...' : 'Refresh Logs'}</span>
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 rounded-2xl bg-emerald-500/5 border border-emerald-500/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400 mb-1">
                <ArrowDownLeft className="w-3.5 h-3.5" />
                <span>Total Received</span>
              </div>
              <p className="text-base sm:text-lg font-black font-mono text-emerald-400 tabular-nums">
                +{formatCurrency(totalReceived)} CM
              </p>
            </div>

            <div className="p-3.5 rounded-2xl bg-amber-500/5 border border-amber-500/20">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-400 mb-1">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>Total Sent</span>
              </div>
              <p className="text-base sm:text-lg font-black font-mono text-amber-400 tabular-nums">
                -{formatCurrency(totalSent)} CM
              </p>
            </div>

            <div className="col-span-2 sm:col-span-1 p-3.5 rounded-2xl bg-white/[0.02] border border-white/10">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-gray-400 mb-1">
                <HistoryIcon className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>Transfers Count</span>
              </div>
              <p className="text-base sm:text-lg font-black font-mono text-white tabular-nums">
                {cmTransfers.length} Transactions
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 border-b border-white/5 pb-3 overflow-x-auto scrollbar-none">
            <button
              type="button"
              onClick={() => setHistoryFilter('all')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                historyFilter === 'all' ? 'bg-[#FFD700] text-black' : 'bg-white/5 text-gray-400 hover:text-white'
              }`}
            >
              All Transfers ({cmTransfers.length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter('received')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                historyFilter === 'received' ? 'bg-emerald-500 text-black' : 'bg-white/5 text-gray-400 hover:text-white'
              }`}
            >
              Received ({cmTransfers.filter(t => t.direction === 'received').length})
            </button>
            <button
              type="button"
              onClick={() => setHistoryFilter('sent')}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap ${
                historyFilter === 'sent' ? 'bg-amber-400 text-black' : 'bg-white/5 text-gray-400 hover:text-white'
              }`}
            >
              Sent ({cmTransfers.filter(t => t.direction === 'sent').length})
            </button>
          </div>

          <div className="space-y-3">
            {filteredTransfers.length > 0 ? (
              filteredTransfers.map((tx) => {
                const isSent = tx.direction === 'sent';
                return (
                  <div
                    key={tx.id}
                    className="p-4 sm:p-5 rounded-2xl bg-black/40 border border-white/10 hover:border-[#FFD700]/30 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
                  >
                    <div className="flex items-start sm:items-center space-x-3.5 min-w-0 flex-1">
                      <div
                        className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 border ${
                          isSent
                            ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                            : 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        }`}
                      >
                        {isSent ? <ArrowUpRight className="w-5 h-5" /> : <ArrowDownLeft className="w-5 h-5" />}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="text-sm font-black text-white">
                            {isSent ? 'Sent CM Token' : 'Received CM Token'}
                          </h4>
                          <span className={`text-xs font-semibold ${isSent ? 'text-amber-400' : 'text-emerald-400'}`}>
                            · {isSent ? 'Outgoing' : 'Incoming'}
                          </span>
                        </div>

                        <p className="text-xs text-gray-300 font-medium truncate mt-0.5">
                          <span className="text-gray-400">{isSent ? 'To: ' : 'From: '}</span>
                          <span className="font-mono text-white font-semibold">{tx.counterparty}</span>
                        </p>

                        <div className="flex items-center gap-2 text-[11px] text-gray-400 mt-1 flex-wrap">
                          <span>
                            {new Date(tx.timestamp).toLocaleString(undefined, {
                              year: 'numeric',
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                          <span>·</span>
                          <span className="font-mono">
                            Tx: {tx.hash.substring(0, 10)}...{tx.hash.substring(tx.hash.length - 6)}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopyTxHash(tx.hash, tx.id)}
                            className="text-gray-400 hover:text-[#FFD700] transition-colors p-0.5"
                            title="Copy transaction hash"
                          >
                            {copiedTxId === tx.id ? (
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto pt-2 sm:pt-0 border-t sm:border-t-0 border-white/5 shrink-0">
                      <span
                        className={`text-base sm:text-lg font-mono font-black tabular-nums ${
                          isSent ? 'text-amber-400' : 'text-emerald-400'
                        }`}
                      >
                        {isSent ? '-' : '+'}{formatCurrency(tx.amount)} CM
                      </span>
                      <span className="text-[11px] font-semibold text-emerald-400 mt-0.5">
                        Completed
                      </span>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="text-center py-12 px-4 rounded-2xl bg-white/[0.01] border border-dashed border-white/10 space-y-4">
                <div className="w-14 h-14 rounded-2xl bg-[#FFD700]/10 border border-[#FFD700]/20 flex items-center justify-center mx-auto text-[#FFD700]">
                  <Coins className="w-7 h-7" />
                </div>
                <div className="max-w-sm mx-auto space-y-1">
                  <h4 className="text-base font-bold text-white">
                    {historyFilter === 'all'
                      ? 'No CM Token Transfers Found'
                      : `No CM Token ${historyFilter === 'sent' ? 'Sends' : 'Receives'} Found`}
                  </h4>
                  <p className="text-xs text-gray-400">
                    {historyFilter === 'all'
                      ? 'You have not sent or received any CM tokens yet. All transfers are recorded to the database ledger.'
                      : `No ${historyFilter} transfers recorded for your account yet.`}
                  </p>
                </div>

                <div className="flex items-center justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => handleTabChange('send')}
                    className="px-4 py-2 rounded-xl bg-[#FFD700] text-black font-bold text-xs uppercase tracking-wider hover:brightness-110"
                  >
                    Send CM Token
                  </button>
                  <button
                    type="button"
                    onClick={() => handleTabChange('receive')}
                    className="px-4 py-2 rounded-xl bg-white/5 border border-white/10 text-white font-bold text-xs uppercase tracking-wider hover:bg-white/10"
                  >
                    Receive CM Token
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* USDT WITHDRAWAL GATEWAY (COMING SOON) */}
      <div className="bg-[#0d1410] border border-emerald-500/35 rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-amber-400">
              USDT Withdrawal: Coming Soon · Phase 2 Liquidity Pool
            </p>
            <h3 className="text-xl sm:text-2xl font-black text-white tracking-tight">
              Direct USDT Instant Cashout Gateway
            </h3>
            <p className="text-gray-300 text-xs sm:text-sm max-w-xl leading-relaxed">
              Automated on-chain USDT withdrawals to Binance, OKX, TrustWallet, and MetaMask are undergoing final multi-sig contract audits. All user balances (${formatCurrency(usdtBalance)} USDT) are 100% reserved and backed.
            </p>
          </div>

          <div className="w-full md:w-auto shrink-0 flex flex-col items-stretch sm:items-end gap-3">
            <div className="p-4 rounded-2xl bg-black/60 border border-white/10 text-center sm:text-right">
              <span className="text-[11px] text-gray-400 block">Your Audited USDT Balance</span>
              <span className="text-2xl font-black font-mono text-emerald-400 tabular-nums">
                ${formatCurrency(usdtBalance)} USDT
              </span>
            </div>
            <button
              disabled
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-white/10 text-gray-400 font-bold text-xs uppercase tracking-wider cursor-not-allowed border border-white/10 flex items-center justify-center gap-2"
            >
              <Clock className="w-4 h-4 text-amber-400" />
              <span>Withdrawal Coming Soon</span>
            </button>
          </div>
        </div>
      </div>

    </div>
  );
}
