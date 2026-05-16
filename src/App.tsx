/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { 
  Home, 
  Plus, 
  Activity, 
  BarChart2, 
  Settings as SettingsIcon, 
  ArrowLeft,
  Calendar,
  Syringe,
  Milk,
  PlusCircle,
  TrendingDown,
  User,
  ChevronRight
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  LineChart,
  Line
} from 'recharts';
import { GoogleGenAI } from "@google/genai";
import { motion, AnimatePresence } from 'motion/react';
import { format, subDays, startOfDay, isAfter, isBefore, addDays } from 'date-fns';
import { db } from './db';
import { type Cattle, type MilkLog, type Vaccination } from './types';
import { cn } from './utils';

// Views
type View = 'dashboard' | 'cattle' | 'vaccinations' | 'stats' | 'profile-add' | 'milk-log';

export default function App() {
  const [currentView, setCurrentView] = useState<View>('dashboard');
  const [selectedCattleId, setSelectedCattleId] = useState<number | null>(null);

  // Queries
  const cattle = useLiveQuery(() => db.cattle.toArray()) || [];
  const milkLogs = useLiveQuery(() => db.milkLogs.toArray()) || [];
  const vaccinations = useLiveQuery(() => db.vaccinations.toArray()) || [];

  // Stats
  const stats = useMemo(() => {
    const totalMilk = milkLogs.reduce((acc, log) => acc + log.morningYield + log.eveningYield, 0);
    const avgYield = milkLogs.length > 0 ? (totalMilk / milkLogs.length).toFixed(1) : '0';
    const pendingVax = vaccinations.filter(v => !v.completedDate && isBefore(new Date(v.scheduledDate), addDays(new Date(), 7)));
    
    return {
      totalCows: cattle.length,
      avgYield,
      pendingVax: pendingVax.length,
      totalMilkToday: milkLogs
        .filter(l => l.date === format(new Date(), 'yyyy-MM-dd'))
        .reduce((acc, l) => acc + l.morningYield + l.eveningYield, 0)
    };
  }, [cattle, milkLogs, vaccinations]);

  const renderView = () => {
    switch (currentView) {
      case 'dashboard':
        return <Dashboard stats={stats} vaccinations={vaccinations} cattle={cattle} onNav={setCurrentView} />;
      case 'cattle':
        return <CattleRegistry cattle={cattle} onAdd={() => setCurrentView('profile-add')} onSelect={(id) => { setSelectedCattleId(id); setCurrentView('stats'); }} />;
      case 'vaccinations':
        return <VaccinationManager vaccinations={vaccinations} cattle={cattle} />;
      case 'stats':
        return <CattleAnalytics cattleId={selectedCattleId} milkLogs={milkLogs} cattle={cattle} onBack={() => setCurrentView('cattle')} />;
      case 'profile-add':
        return <CattleForm onCancel={() => setCurrentView('cattle')} onSuccess={() => setCurrentView('cattle')} />;
      case 'milk-log':
        return <MilkEntry cattle={cattle} onCancel={() => setCurrentView('dashboard')} onSuccess={() => setCurrentView('dashboard')} />;
      default:
        return <Dashboard stats={stats} vaccinations={vaccinations} cattle={cattle} onNav={setCurrentView} />;
    }
  };

  return (
    <div className="min-h-screen pb-20 flex flex-col max-w-md mx-auto bg-gray-50 shadow-xl overflow-hidden relative">
      {/* Header */}
      <header className="fixed top-0 w-full max-w-md bg-white border-b z-20 px-4 h-16 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 bg-emerald-600 rounded-lg flex items-center justify-center">
            <User className="text-white w-5 h-5" />
          </div>
          <h1 className="font-serif italic text-xl text-emerald-900 leading-none">Gokula Health</h1>
        </div>
        <button onClick={() => setCurrentView('profile-add')} className="w-10 h-10 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center hover:bg-emerald-100 transition-colors">
          <Plus className="w-6 h-6" />
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 mt-16 px-4 py-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentView}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
          >
            {renderView()}
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 w-full max-w-md bg-white border-t px-6 h-16 flex items-center justify-between z-20">
        <NavItem 
          active={currentView === 'dashboard'} 
          icon={<Home size={22} />} 
          label="Home" 
          onClick={() => setCurrentView('dashboard')} 
        />
        <NavItem 
          active={currentView === 'cattle'} 
          icon={<Activity size={22} />} 
          label="Cattle" 
          onClick={() => setCurrentView('cattle')} 
        />
        <div className="relative -top-6">
          <button 
            onClick={() => setCurrentView('milk-log')}
            className="w-14 h-14 bg-emerald-600 rounded-full shadow-lg shadow-emerald-200 flex items-center justify-center text-white ring-4 ring-white"
          >
            <Milk size={28} />
          </button>
        </div>
        <NavItem 
          active={currentView === 'vaccinations'} 
          icon={<Calendar size={22} />} 
          label="Alerts" 
          onClick={() => setCurrentView('vaccinations')} 
        />
        <NavItem 
          active={currentView === 'stats'} 
          icon={<BarChart2 size={22} />} 
          label="Yield" 
          onClick={() => {
            if (cattle.length > 0) {
              setSelectedCattleId(cattle[0].id || null);
              setCurrentView('stats');
            } else {
              setCurrentView('cattle');
            }
          }} 
        />
      </nav>
    </div>
  );
}

function NavItem({ active, icon, label, onClick }: { active: boolean; icon: React.ReactNode; label: string; onClick: () => void }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-0.5 transition-colors",
        active ? "text-emerald-700" : "text-gray-400"
      )}
    >
      {icon}
      <span className="text-[10px] font-medium uppercase tracking-wider">{label}</span>
      {active && (
        <motion.div 
          layoutId="nav-dot"
          className="w-1 h-1 bg-emerald-600 rounded-full mt-0.5" 
        />
      )}
    </button>
  );
}

// Sub-components
function Dashboard({ stats, vaccinations, cattle, onNav }: any) {
  const upcomingVax = vaccinations
    .filter((v: any) => !v.completedDate)
    .sort((a: any, b: any) => new Date(a.scheduledDate).getTime() - new Date(b.scheduledDate).getTime())
    .slice(0, 2);

  return (
    <div className="space-y-6">
      {/* Stats Cards */}
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Live Cattle" value={stats.totalCows} icon={<User size={16} />} color="emerald" />
        <StatCard label="Milk/Day" value={`${stats.totalMilkToday}L`} icon={<Milk size={16} />} color="blue" />
        <StatCard label="Avg Yield" value={`${stats.avgYield}L`} icon={<TrendingDown size={16} className="rotate-180" />} color="amber" />
        <StatCard label="Alerts" value={stats.pendingVax} icon={<Syringe size={16} />} color="rose" />
      </div>

      {/* Upcoming Vaccinations Section */}
      <section>
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-serif italic text-lg text-emerald-900">Health Alerts</h2>
          <button onClick={() => onNav('vaccinations')} className="text-xs font-semibold text-emerald-600 uppercase tracking-widest">View All</button>
        </div>
        <div className="space-y-3">
          {upcomingVax.length > 0 ? upcomingVax.map((v: any) => (
            <div key={v.id} className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center gap-4">
              <div className="w-10 h-10 bg-rose-50 rounded-xl flex items-center justify-center text-rose-500">
                <Syringe size={20} />
              </div>
              <div className="flex-1">
                <h3 className="font-medium text-gray-900">{v.name}</h3>
                <p className="text-xs text-gray-500">Scheduled: {format(new Date(v.scheduledDate), 'MMM dd, yyyy')}</p>
              </div>
              <ChevronRight size={16} className="text-gray-300" />
            </div>
          )) : (
            <div className="bg-emerald-50/50 p-6 rounded-2xl border border-dotted border-emerald-200 text-center">
              <p className="text-sm text-emerald-700 italic font-serif">All livestock in optimal health. No pending vaccinations.</p>
            </div>
          )}
        </div>
      </section>

      {/* Recent Milk Yield Section preview would go here */}
      <section className="bg-emerald-900 rounded-3xl p-6 text-white relative overflow-hidden">
        <div className="relative z-10">
          <h2 className="font-serif italic text-xl mb-1">Yield Insights</h2>
          <p className="text-emerald-100 text-sm opacity-80 mb-4 font-light">Morning yield is up by 12% across the herd. Optimal feeding patterns detected.</p>
          <button onClick={() => onNav('stats')} className="bg-white/10 hover:bg-white/20 px-4 py-2 rounded-full text-xs font-medium backdrop-blur-sm transition-colors">
            Analyze Trends
          </button>
        </div>
        <Milk size={80} className="absolute -bottom-6 -right-6 text-emerald-800 opacity-30 rotate-12" />
      </section>
    </div>
  );
}

function StatCard({ label, value, icon, color }: any) {
  const colors: any = {
    emerald: 'bg-emerald-50 text-emerald-600',
    blue: 'bg-blue-50 text-blue-600',
    amber: 'bg-amber-50 text-amber-600',
    rose: 'bg-rose-50 text-rose-600'
  };

  return (
    <div className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
      <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center mb-3", colors[color])}>
        {icon}
      </div>
      <p className="text-[10px] uppercase tracking-widest text-gray-400 font-semibold mb-1">{label}</p>
      <p className="text-xl font-bold text-gray-900">{value}</p>
    </div>
  );
}

function CattleRegistry({ cattle, onAdd, onSelect }: any) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="font-serif italic text-2xl text-emerald-900 leading-tight">Your Livestock</h2>
        <button onClick={onAdd} className="flex items-center gap-1 text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider">
          <PlusCircle size={14} /> Add New
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4">
        {cattle.length > 0 ? cattle.map((c: any) => (
          <div 
            key={c.id} 
            onClick={() => onSelect(c.id)}
            className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center gap-4 cursor-pointer hover:border-emerald-200 transition-all group"
          >
            <div className="w-16 h-16 bg-emerald-100 rounded-2xl overflow-hidden flex items-center justify-center">
              {c.photoUrl ? (
                <img src={c.photoUrl} alt={c.name} className="w-full h-full object-cover" />
              ) : (
                <span className="text-emerald-300 font-serif text-3xl font-bold">{c.name[0]}</span>
              )}
            </div>
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-0.5">
                <h3 className="font-bold text-gray-900">{c.name}</h3>
                <span className="text-[10px] bg-gray-100 px-2 py-0.5 rounded text-gray-500 font-bold uppercase">{c.tagId}</span>
              </div>
              <p className="text-xs text-gray-500">{c.breed} • {c.status}</p>
            </div>
            <div className="bg-emerald-50 w-8 h-8 rounded-full flex items-center justify-center text-emerald-600 opacity-0 group-hover:opacity-100 transition-opacity">
              <ChevronRight size={16} />
            </div>
          </div>
        )) : (
          <div className="py-20 text-center space-y-4">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-300">
               <User size={40} />
            </div>
            <p className="text-gray-400 font-serif italic">Your barn is empty. Start by adding your first cattle.</p>
          </div>
        )}
      </div>
    </div>
  );
}

// Form components
function CattleForm({ onCancel, onSuccess }: any) {
  const [formData, setFormData] = useState<Partial<Cattle>>({
    name: '',
    tagId: '',
    breed: '',
    birthDate: format(new Date(), 'yyyy-MM-dd'),
    status: 'active'
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await db.cattle.add(formData as Cattle);
      onSuccess();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={onCancel} className="p-2 -ml-2 text-gray-400"><ArrowLeft size={24} /></button>
        <h2 className="font-serif italic text-2xl text-emerald-900">Register Cattle</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 space-y-4">
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 block mb-1">Ear Tag ID *</label>
            <input 
              required
              className="w-full bg-gray-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              placeholder="e.g. GJ-23-456"
              value={formData.tagId}
              onChange={e => setFormData({ ...formData, tagId: e.target.value })}
            />
          </div>
          <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 block mb-1">Name / Nickname</label>
            <input 
              required
              className="w-full bg-gray-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              placeholder="e.g. Lakshmi"
              value={formData.name}
              onChange={e => setFormData({ ...formData, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 block mb-1">Breed</label>
              <input 
                className="w-full bg-gray-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                placeholder="e.g. Gir"
                value={formData.breed}
                onChange={e => setFormData({ ...formData, breed: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 block mb-1">Birth date</label>
              <input 
                type="date"
                className="w-full bg-gray-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
                value={formData.birthDate}
                onChange={e => setFormData({ ...formData, birthDate: e.target.value })}
              />
            </div>
          </div>
        </div>

        <button 
          type="submit" 
          className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-200 mt-4 active:scale-[0.98] transition-transform"
        >
          Complete Registration
        </button>
      </form>
    </div>
  );
}

function MilkEntry({ cattle, onCancel, onSuccess }: any) {
  const [formData, setFormData] = useState({
    cattleId: cattle[0]?.id || '',
    morningYield: '',
    eveningYield: '',
    date: format(new Date(), 'yyyy-MM-dd')
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.cattleId) return;
    
    try {
      await db.milkLogs.add({
        cattleId: Number(formData.cattleId),
        morningYield: Number(formData.morningYield),
        eveningYield: Number(formData.eveningYield),
        date: formData.date
      });
      onSuccess();
    } catch (err) {
      console.error(err);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={onCancel} className="p-2 -ml-2 text-gray-400"><ArrowLeft size={24} /></button>
        <h2 className="font-serif italic text-2xl text-emerald-900">Milk Diary</h2>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="bg-white p-6 rounded-3xl border border-gray-100 space-y-5">
           <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 block mb-1">Select Cattle</label>
            <select 
              className="w-full bg-gray-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none appearance-none"
              value={formData.cattleId}
              onChange={e => setFormData({ ...formData, cattleId: e.target.value })}
            >
              {cattle.map((c: any) => (
                <option key={c.id} value={c.id}>{c.name} ({c.tagId})</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="bg-blue-50/50 p-4 rounded-2xl border border-blue-100">
              <label className="text-[10px] uppercase tracking-widest font-bold text-blue-400 block mb-2">Morning (L)</label>
              <input 
                type="number"
                step="0.1"
                required
                className="w-full bg-white border-none rounded-xl p-3 text-lg font-bold text-blue-900 outline-none"
                value={formData.morningYield}
                onChange={e => setFormData({ ...formData, morningYield: e.target.value })}
              />
            </div>
            <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100">
              <label className="text-[10px] uppercase tracking-widest font-bold text-amber-400 block mb-2">Evening (L)</label>
              <input 
                type="number"
                step="0.1"
                required
                className="w-full bg-white border-none rounded-xl p-3 text-lg font-bold text-amber-900 outline-none"
                value={formData.eveningYield}
                onChange={e => setFormData({ ...formData, eveningYield: e.target.value })}
              />
            </div>
          </div>

           <div>
            <label className="text-[10px] uppercase tracking-widest font-bold text-gray-400 block mb-1">Date</label>
            <input 
              type="date"
              className="w-full bg-gray-50 border-none rounded-xl p-3 text-sm focus:ring-2 focus:ring-emerald-500 outline-none"
              value={formData.date}
              onChange={e => setFormData({ ...formData, date: e.target.value })}
            />
          </div>
        </div>

        <button 
          type="submit" 
          className="w-full bg-emerald-600 text-white font-bold py-4 rounded-2xl shadow-lg shadow-emerald-200 mt-4"
        >
          Log Yield Data
        </button>
      </form>
    </div>
  );
}

// Initialize Gemini
const genAI = new GoogleGenAI(process.env.GEMINI_API_KEY || '');

function CattleAnalytics({ cattleId, milkLogs, cattle, onBack }: any) {
  const [insight, setInsight] = useState<string>('Analyzing yield patterns...');
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const selectedCattle = cattle.find((c: any) => c.id === cattleId);
  const logs = useMemo(() => {
    return milkLogs
      .filter((l: any) => l.cattleId === cattleId)
      .sort((a: any, b: any) => new Date(a.date).getTime() - new Date(b.date).getTime())
      .slice(-14)
      .map((l: any) => ({
        ...l,
        total: l.morningYield + l.eveningYield,
        displayDate: format(new Date(l.date), 'MMM dd')
      }));
  }, [milkLogs, cattleId]);

  const totalYield = logs.reduce((acc: number, l: any) => acc + l.total, 0);
  const avgYield = logs.length > 0 ? (totalYield / logs.length).toFixed(1) : '0';

  useEffect(() => {
    async function getInsights() {
      if (logs.length < 3 || isAnalyzing) return;
      setIsAnalyzing(true);
      try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash" });
        const dataStr = logs.map((l: any) => `${l.date}: ${l.total}L`).join(', ');
        const prompt = `As a veterinary livestock expert, analyze this milk yield data for a ${selectedCattle?.breed} cow named ${selectedCattle?.name}: ${dataStr}. Provide a single sentence health insight or actionable feeding advice. Keep it under 150 characters. No markdown.`;
        
        const result = await model.generateContent(prompt);
        const response = await result.response;
        setInsight(response.text());
      } catch (err) {
        setInsight('Maintain consistent feeding and water access for optimal yield.');
      } finally {
        setIsAnalyzing(false);
      }
    }
    getInsights();
  }, [logs.length, cattleId]);

  if (!selectedCattle) return null;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <button onClick={onBack} className="p-2 -ml-2 text-gray-400"><ArrowLeft size={24} /></button>
        <h2 className="font-serif italic text-2xl text-emerald-900">Analytics</h2>
      </div>

      <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm relative overflow-hidden">
        <div className="relative z-10">
          <div className="flex items-center gap-2 mb-2">
            <h3 className="font-bold text-lg">{selectedCattle.name}</h3>
            <span className="text-[10px] bg-emerald-50 text-emerald-600 px-2 py-0.5 rounded font-bold uppercase tracking-widest">{selectedCattle.tagId}</span>
          </div>
          <div className="grid grid-cols-2 gap-4 mt-4">
            <div className="bg-gray-50/50 p-4 rounded-2xl text-center">
              <p className="text-[10px] text-gray-400 uppercase font-black tracking-tighter mb-1">Avg Weekly</p>
              <p className="text-2xl font-bold text-emerald-900">{avgYield}<span className="text-xs font-normal ml-0.5 opacity-60">L</span></p>
            </div>
            <div className="bg-gray-50/50 p-4 rounded-2xl text-center">
              <p className="text-[10px] text-gray-400 uppercase font-black tracking-tighter mb-1">Status</p>
              <p className="text-2xl font-bold text-emerald-700">{selectedCattle.status}</p>
            </div>
          </div>
        </div>
      </div>

      <section>
        <h2 className="font-serif italic text-lg text-emerald-900 mb-4 px-1">Production Trend</h2>
        <div className="bg-white p-4 rounded-3xl border border-gray-100 shadow-sm aspect-[4/3] w-full h-[300px]">
          {logs.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={logs}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                <XAxis 
                  dataKey="displayDate" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fontSize: 10, fill: '#9ca3af' }}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                />
                <Line 
                  type="monotone" 
                  dataKey="total" 
                  stroke="#10b981" 
                  strokeWidth={3} 
                  dot={{ fill: '#10b981', r: 4 }}
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </LineChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 text-sm italic py-10 px-6 text-center">
               <Milk size={40} className="mb-2 opacity-20" />
               No yield data reported. Start logging daily milk entries.
            </div>
          )}
        </div>
      </section>

      <motion.section 
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="bg-emerald-900 p-6 rounded-3xl text-white shadow-lg space-y-3"
      >
        <div className="flex items-center gap-2">
          <Activity size={18} className="text-emerald-400" />
          <h3 className="font-serif italic text-lg">Health Guard AI</h3>
        </div>
        <p className="text-sm font-light leading-relaxed text-emerald-50 opacity-90">
          {insight}
        </p>
      </motion.section>
    </div>
  );
}


function VaccinationManager({ vaccinations, cattle }: any) {
  const [showAdd, setShowAdd] = useState(false);
  const [vaxName, setVaxName] = useState('');
  const [vaxDate, setVaxDate] = useState(format(new Date(), 'yyyy-MM-dd'));
  const [selectedCattle, setSelectedCattle] = useState(cattle[0]?.id || '');

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCattle || !vaxName) return;
    await db.vaccinations.add({
      cattleId: Number(selectedCattle),
      name: vaxName,
      scheduledDate: vaxDate
    });
    setShowAdd(false);
    setVaxName('');
  };

  const upcoming = vaccinations.filter((v: any) => !v.completedDate);
  const history = vaccinations.filter((v: any) => v.completedDate);

  const markComplete = async (id: number) => {
    await db.vaccinations.update(id, { completedDate: format(new Date(), 'yyyy-MM-dd') });
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif italic text-2xl text-emerald-900">Health Alerts</h2>
        <button 
          onClick={() => setShowAdd(true)}
          className="bg-emerald-600 text-white p-2 rounded-full shadow-lg"
        >
          <Plus size={20} />
        </button>
      </div>

      <AnimatePresence>
        {showAdd && (
          <motion.div 
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden bg-white rounded-3xl border-2 border-emerald-100 p-6 space-y-4"
          >
            <h3 className="font-bold text-gray-900">Schedule Reminder</h3>
            <div className="space-y-3">
              <input 
                placeholder="Vaccine Name (e.g. FMD)"
                className="w-full bg-gray-50 rounded-xl p-3 text-sm outline-none"
                value={vaxName}
                onChange={e => setVaxName(e.target.value)}
              />
              <select 
                className="w-full bg-gray-50 rounded-xl p-3 text-sm outline-none"
                value={selectedCattle}
                onChange={e => setSelectedCattle(e.target.value)}
              >
                {cattle.map((c: any) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
              <input 
                type="date"
                className="w-full bg-gray-50 rounded-xl p-3 text-sm outline-none"
                value={vaxDate}
                onChange={e => setVaxDate(e.target.value)}
              />
              <div className="flex gap-2 pt-2">
                <button onClick={() => setShowAdd(false)} className="flex-1 py-3 text-sm font-bold text-gray-400">Cancel</button>
                <button onClick={handleAdd} className="flex-1 py-3 text-sm font-bold bg-emerald-600 text-white rounded-xl">Save</button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <section>
        <h3 className="text-[10px] uppercase tracking-widest font-bold text-gray-400 mb-3 ml-1">Upcoming Shots</h3>
        <div className="space-y-3">
          {upcoming.map((v: any) => (
            <div key={v.id} className="bg-white p-4 rounded-2xl border border-gray-100 flex items-center gap-4">
              <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center text-amber-500">
                <Syringe size={20} />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-gray-900 text-sm">{v.name}</h4>
                <p className="text-[10px] text-gray-400 uppercase font-semibold">Cattle: {cattle.find((c: any) => c.id === v.cattleId)?.name}</p>
                <p className="text-xs text-rose-500 font-medium">Due: {format(new Date(v.scheduledDate), 'MMM dd')}</p>
              </div>
              <button 
                onClick={() => markComplete(v.id)}
                className="bg-emerald-50 text-emerald-600 px-3 py-1.5 rounded-lg text-xs font-bold"
              >
                Done
              </button>
            </div>
          ))}
          {upcoming.length === 0 && <p className="text-center py-10 text-gray-400 text-sm italic">All set! No pending vaccinations.</p>}
        </div>
      </section>
    </div>
  );
}

