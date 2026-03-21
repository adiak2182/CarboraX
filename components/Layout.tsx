import React, { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { LayoutDashboard, TrendingUp, PieChart, Menu, X, Bell, Search, Wallet, History, Settings, BrainCircuit, Mic, Trash2 } from 'lucide-react';
import { useUser } from '../context/UserContext';
import { useMarket } from '../context/MarketContext';
import { WalletModal } from './WalletModal';

export const Layout: React.FC = () => {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [showWalletModal, setShowWalletModal] = useState<'deposit' | 'withdraw' | null>(null);
  
  const { balance, resetData } = useUser();
  const { globalFeed } = useMarket();

  const handleReset = () => {
    if (window.confirm('Are you sure you want to reset all app data? This will clear your portfolio, balance, and market history.')) {
      resetData();
    }
  };

  const navItems = [
    { path: '/', label: 'Dashboard', icon: LayoutDashboard },
    { path: '/market', label: 'Market', icon: TrendingUp },
    { path: '/portfolio', label: 'Portfolio', icon: PieChart },
    { path: '/credocarbon-ai', label: 'AI Analyst', icon: BrainCircuit },
    { path: '/voice-advisor', label: 'Voice Advisor', icon: Mic },
    { path: '/transactions', label: 'Transactions', icon: History },
  ];

  return (
    <div className="flex flex-col h-screen bg-charcoal-900 text-stone-100 overflow-hidden">
      {/* Global Market Ticker */}
      {globalFeed.length > 0 && (
        <div className="bg-charcoal-950 border-b border-charcoal-800 py-1.5 overflow-hidden whitespace-nowrap z-[60] flex-shrink-0">
          <div className="animate-marquee flex gap-12 items-center">
            {[...globalFeed, ...globalFeed, ...globalFeed].map((item, idx) => (
              <div key={`${item.name}-${idx}`} className="flex items-center gap-2 text-[10px] font-mono">
                <span className="text-stone-400 font-bold">{item.name}:</span>
                <span className="text-stone-100">{item.currencySymbol || '$'}{item.price.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                <span className={`flex items-center ${item.change >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                  ({item.change >= 0 ? '+' : ''}{item.change.toFixed(1)}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar - Desktop */}
        <aside className="glass-sidebar w-64 p-6 flex flex-col justify-between hidden lg:flex relative z-20">
          <div>
            <div className="flex items-center gap-3 mb-8">
              <span className="text-xl font-bold text-stone-50">CarboraX</span>
            </div>
            <nav>
              <ul className="space-y-2">
                {navItems.map((item) => (
                  <li key={item.path}>
                    <NavLink
                      to={item.path}
                      className={({ isActive }) =>
                        `flex items-center gap-3 p-3 rounded-xl text-stone-300 hover:bg-charcoal-700 transition-colors ${
                          isActive ? 'nav-active' : ''
                        }`
                      }
                    >
                      <item.icon className="w-5 h-5" aria-hidden="true" />
                      <span className="font-medium">{item.label}</span>
                    </NavLink>
                  </li>
                ))}
              </ul>
            </nav>
          </div>

          <div className="border-t border-charcoal-700 pt-6 space-y-2">
              <NavLink
                  to="/settings"
                  className={({ isActive }) =>
                      `flex items-center gap-3 p-3 rounded-xl text-stone-300 hover:bg-charcoal-700 transition-colors ${
                      isActive ? 'nav-active' : ''
                      }`
                  }
              >
                  <Settings className="w-5 h-5" aria-hidden="true" />
                  <span className="font-medium">Settings</span>
              </NavLink>
              <button
                  onClick={handleReset}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                  <Trash2 className="w-5 h-5" aria-hidden="true" />
                  <span className="font-medium">Reset Data</span>
              </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Bar - Mobile & Desktop */}
          <header className="bg-charcoal-800 border-b border-charcoal-700 p-4 flex items-center justify-between sticky top-0 z-10 shadow-sm">
            <div className="flex items-center gap-4 lg:hidden">
              <button onClick={() => setIsSidebarOpen(true)} className="p-2 rounded-full hover:bg-charcoal-700 text-stone-300" aria-label="Open sidebar menu">
                <Menu className="w-6 h-6" />
              </button>
              <span className="text-xl font-bold text-stone-50">CarboraX</span>
            </div>

            <div className="flex items-center gap-4 ml-auto">
              <button className="p-2 rounded-full hover:bg-charcoal-700 text-stone-300" aria-label="Search">
                <Search className="w-5 h-5" />
              </button>
              <button className="p-2 rounded-full hover:bg-charcoal-700 text-stone-300 relative" aria-label="Notifications">
                <Bell className="w-5 h-5" />
                <span className="absolute top-1 right-1 block h-2 w-2 rounded-full bg-rose-500 ring-2 ring-charcoal-800"></span>
              </button>

              <div className="h-8 w-px bg-charcoal-700 mx-2 hidden sm:block"></div>

              <div className="flex items-center bg-charcoal-700 rounded-full pr-3 py-1 pl-1 border border-charcoal-600 shadow-sm">
                  <div className="p-2 rounded-full bg-carbora-green-600 text-white mr-2">
                      <Wallet className="w-4 h-4" aria-hidden="true" />
                  </div>
                  <div>
                      <span className="text-sm font-semibold text-stone-100">${balance.toFixed(2)}</span>
                      <span className="text-xs text-stone-400 ml-1 hidden sm:inline">USD</span>
                  </div>
                  <div className="flex ml-4 gap-2">
                      <button 
                          onClick={() => setShowWalletModal('deposit')}
                          className="text-carbora-green-400 hover:text-carbora-green-300 text-sm font-medium transition-colors p-1 rounded hover:bg-charcoal-600"
                      >
                          Deposit
                      </button>
                      <div className="w-px h-4 bg-charcoal-600"></div>
                      <button 
                          onClick={() => setShowWalletModal('withdraw')}
                          className="text-rose-400 hover:text-rose-300 text-sm font-medium transition-colors p-1 rounded hover:bg-charcoal-600"
                      >
                          Withdraw
                      </button>
                  </div>
              </div>
            </div>
          </header>

          {/* Mobile Sidebar Overlay */}
          {isSidebarOpen && (
            <div
              className="fixed inset-0 bg-charcoal-900/70 backdrop-blur-sm z-40 lg:hidden"
              onClick={() => setIsSidebarOpen(false)}
              aria-hidden="true"
            ></div>
          )}

          <aside
            className={`glass-sidebar fixed top-0 left-0 h-full w-64 p-6 flex flex-col justify-between z-50 transform transition-transform duration-300 lg:hidden 
              ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full'}`}
          >
            <div>
              <div className="flex items-center justify-between mb-8">
                <div className="flex items-center gap-3">
                  <span className="text-xl font-bold text-stone-50">CarboraX</span>
                </div>
                <button onClick={() => setIsSidebarOpen(false)} className="p-2 rounded-full hover:bg-charcoal-700 text-stone-300" aria-label="Close sidebar menu">
                  <X className="w-6 h-6" />
                </button>
              </div>
              <nav>
                <ul className="space-y-2">
                  {navItems.map((item) => (
                    <li key={item.path}>
                      <NavLink
                        to={item.path}
                        onClick={() => setIsSidebarOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 p-3 rounded-xl text-stone-300 hover:bg-charcoal-700 transition-colors ${
                            isActive ? 'nav-active' : ''
                          }`
                        }
                      >
                        <item.icon className="w-5 h-5" aria-hidden="true" />
                        <span className="font-medium">{item.label}</span>
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </nav>
            </div>

            <div className="border-t border-charcoal-700 pt-6 space-y-2">
              <NavLink
                  to="/settings"
                  onClick={() => setIsSidebarOpen(false)}
                  className={({ isActive }) =>
                      `flex items-center gap-3 p-3 rounded-xl text-stone-300 hover:bg-charcoal-700 transition-colors ${
                      isActive ? 'nav-active' : ''
                      }`
                  }
              >
                  <Settings className="w-5 h-5" aria-hidden="true" />
                  <span className="font-medium">Settings</span>
              </NavLink>
              <button
                  onClick={handleReset}
                  className="w-full flex items-center gap-3 p-3 rounded-xl text-rose-400 hover:bg-rose-500/10 transition-colors"
              >
                  <Trash2 className="w-5 h-5" aria-hidden="true" />
                  <span className="font-medium">Reset Data</span>
              </button>
            </div>
          </aside>

          {/* Page Content */}
          <main className="flex-1 overflow-y-auto custom-scrollbar p-6 bg-charcoal-900">
            <Outlet />
          </main>
        </div>
      </div>

      {showWalletModal && <WalletModal type={showWalletModal} onClose={() => setShowWalletModal(null)} />}
    </div>
  );
};
