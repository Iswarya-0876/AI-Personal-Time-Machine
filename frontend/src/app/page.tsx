'use client';

import Link from 'next/link';
import { motion } from 'framer-motion';
import { Clock, ShieldCheck, Zap } from 'lucide-react';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-slate-900 text-white flex flex-col items-center justify-center p-8">
      <motion.div
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.8 }}
        className="max-w-4xl text-center"
      >
        <h1 className="text-6xl font-extrabold mb-6 bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-purple-600">
          AI Personal Time Machine
        </h1>
        <p className="text-xl text-slate-300 mb-10">
          Experience your past, present, and future. Our advanced AI constructs a comprehensive digital twin from your data footprint.
        </p>

        <div className="flex gap-6 justify-center mb-16">
          <Link href="/login" className="px-8 py-3 rounded-full bg-blue-600 hover:bg-blue-700 font-semibold transition-all shadow-lg hover:shadow-blue-500/25">
            Login
          </Link>
          <Link href="/register" className="px-8 py-3 rounded-full bg-slate-800 border border-slate-700 hover:bg-slate-700 font-semibold transition-all">
            Get Started
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 text-left">
          <div className="p-6 bg-slate-800/50 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
            <Clock className="w-10 h-10 text-blue-400 mb-4" />
            <h3 className="text-xl font-bold mb-2">Temporal Analytics</h3>
            <p className="text-slate-400">View how your habits and metrics evolve across different timelines and periods.</p>
          </div>
          <div className="p-6 bg-slate-800/50 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
            <Zap className="w-10 h-10 text-purple-400 mb-4" />
            <h3 className="text-xl font-bold mb-2">Predictive Twin</h3>
            <p className="text-slate-400">Simulate future career and health trajectories based on your historical data.</p>
          </div>
          <div className="p-6 bg-slate-800/50 rounded-2xl border border-slate-700/50 backdrop-blur-sm">
            <ShieldCheck className="w-10 h-10 text-emerald-400 mb-4" />
            <h3 className="text-xl font-bold mb-2">Privacy First</h3>
            <p className="text-slate-400">Your temporal data is encrypted and completely under your control at all times.</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
