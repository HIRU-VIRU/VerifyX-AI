import React from "react";
import { NetworkGraph } from "../../../components/admin/NetworkGraph";
import { AlertTriangle, Activity, Users, ShieldAlert } from "lucide-react";

export default function AdminRingsDashboard() {
  return (
    <div className="min-h-screen bg-gray-50 text-gray-900 p-6 md:p-8 animate-fade-in">
      <div className="max-w-7xl mx-auto">
        <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8 border-b border-gray-200 pb-6">
          <div>
            <div className="flex items-center gap-2 text-primary mb-1">
              <ShieldAlert size={20} />
              <span className="text-sm font-bold uppercase tracking-wider">VerifyX Security Operations</span>
            </div>
            <h1 className="text-3xl font-bold text-gray-900">Anomaly Detection: Synthetic Rings</h1>
            <p className="text-gray-600 mt-1">Live heuristic analysis of onboarding requests based on ZK metadata.</p>
          </div>
          <div className="bg-red-50 border border-primary/20 text-primary px-4 py-2 rounded-lg flex items-center gap-3">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
            </span>
            <span className="font-semibold text-sm">Active Threat Detected (Severity: High)</span>
          </div>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div className="bg-white border border-gray-200 shadow-sm p-5 rounded-xl">
             <div className="flex items-center gap-3 text-gray-500 mb-2">
              <AlertTriangle size={18} /> <span className="font-medium text-gray-700">Flagged Intents</span>
             </div>
             <p className="text-3xl font-bold text-gray-900">5 <span className="text-sm font-normal text-primary ml-1">+500% spike</span></p>
          </div>
          <div className="bg-white border border-gray-200 shadow-sm p-5 rounded-xl">
             <div className="flex items-center gap-3 text-gray-500 mb-2">
              <Users size={18} /> <span className="font-medium text-gray-700">Shared Identities</span>
             </div>
             <p className="text-3xl font-bold text-gray-900">1 <span className="text-sm font-normal text-gray-500 ml-1">Ring Detected</span></p>
          </div>
          <div className="bg-white border border-gray-200 shadow-sm p-5 rounded-xl">
             <div className="flex items-center gap-3 text-gray-500 mb-2">
              <Activity size={18} /> <span className="font-medium text-gray-700">Avg Anomaly Score</span>
             </div>
             <p className="text-3xl font-bold text-gray-900">92.4 <span className="text-sm font-normal text-gray-500 ml-1">/ 100</span></p>
          </div>
          <div className="bg-red-50 border border-red-100 p-5 rounded-xl flex flex-col justify-center">
            <button className="bg-primary hover:bg-red-600 text-white font-medium py-2 rounded w-full transition-colors transition">
              Quarantine Ring
            </button>
          </div>
        </div>

        <div className="bg-white border border-gray-200 shadow-sm rounded-xl p-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-gray-900">Identity Graph Visualization</h2>
            <span className="text-xs bg-gray-100 border border-gray-200 text-gray-600 px-3 py-1 rounded-full">react-force-graph-2d</span>
          </div>
          <p className="text-gray-600 mb-6 max-w-3xl">
            This force-directed graph correlates users based on device telemetry (device fingerprints, user agents, IP subnets) attached to their zero-knowledge KYC requests.
          </p>
          
          {/* Force Directed Graph Component */}
          <NetworkGraph />
          
        </div>
      </div>
    </div>
  );
}
