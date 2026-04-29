"use client";

import React, { useState, useEffect, useRef } from "react";
import dynamic from "next/dynamic";

// React-force-graph-2d does not support SSR, so we must load it dynamically
const ForceGraph2D = dynamic(() => import("react-force-graph-2d"), {
  ssr: false,
});

interface GraphData {
  nodes: any[];
  links: any[];
}

export function NetworkGraph() {
  const [dimensions, setDimensions] = useState({ width: 800, height: 600 });
  const containerRef = useRef<HTMLDivElement>(null);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
    if (containerRef.current) {
      setDimensions({
        width: containerRef.current.clientWidth,
        height: containerRef.current.clientHeight,
      });
    }
    
    const handleResize = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        });
      }
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  // Demo Mock Data:
  // Shows 5 flagged users connecting to the same IP and Device Fingerprint
  // Alongside a few regular isolated users
  const data: GraphData = {
    nodes: [
      // Synthetic Ring (Seeded 5-user ring)
      { id: "U1", label: "User 1 (Flagged)", group: "fraud", val: 5 },
      { id: "U2", label: "User 2 (Flagged)", group: "fraud", val: 5 },
      { id: "U3", label: "User 3 (Flagged)", group: "fraud", val: 5 },
      { id: "U4", label: "User 4 (Flagged)", group: "fraud", val: 5 },
      { id: "U5", label: "User 5 (Flagged)", group: "fraud", val: 5 },
      
      // Shared Infrastructure
      { id: "IP_Suspicious", label: "IP: 104.28.x.x (Shared)", group: "ip_flagged", val: 6 },
      { id: "FP_Suspicious", label: "Device: iPhone 14 / WebKit FP: 9a2f...", group: "device_flagged", val: 6 },
      
      // Normal Users
      { id: "U6", label: "User 6 (Legit)", group: "legit", val: 3 },
      { id: "IP_6", label: "IP: 49.32.x.x", group: "ip", val: 2 },
      { id: "FP_6", label: "Device: Safe", group: "device", val: 2 },

      { id: "U7", label: "User 7 (Legit)", group: "legit", val: 3 },
      { id: "IP_7", label: "IP: 14.12.x.x", group: "ip", val: 2 },
    ],
    links: [
      // Ring Connections
      { source: "U1", target: "IP_Suspicious", value: 2 },
      { source: "U2", target: "IP_Suspicious", value: 2 },
      { source: "U3", target: "IP_Suspicious", value: 2 },
      { source: "U4", target: "IP_Suspicious", value: 2 },
      { source: "U5", target: "IP_Suspicious", value: 2 },

      { source: "U1", target: "FP_Suspicious", value: 2 },
      { source: "U2", target: "FP_Suspicious", value: 2 },
      { source: "U4", target: "FP_Suspicious", value: 2 },
      
      // Legit Connections
      { source: "U6", target: "IP_6", value: 1 },
      { source: "U6", target: "FP_6", value: 1 },
      { source: "U7", target: "IP_7", value: 1 },
    ],
  };

  const getNodeColor = (node: any) => {
    switch (node.group) {
      case "fraud": return "#ef4444"; // Red
      case "ip_flagged": return "#b91c1c"; // Dark Red
      case "device_flagged": return "#ea580c"; // Orange
      case "legit": return "#3b82f6"; // Blue
      case "ip": return "#94a3b8"; // Slate 400
      case "device": return "#cbd5e1"; // Slate 300
      default: return "#1e293b"; // Slate 800
    }
  };

  return (
    <div ref={containerRef} className="w-full h-[600px] bg-slate-50 border border-gray-200 rounded-xl overflow-hidden relative">
      {isMounted && (
        <ForceGraph2D
          width={dimensions.width}
          height={dimensions.height}
          graphData={data}
          nodeColor={getNodeColor}
          nodeRelSize={6}
          linkColor={(link: any) => (link.source.group?.includes("flagged") || link.target.group?.includes("flagged") ? "rgba(239, 68, 68, 0.4)" : "rgba(148, 163, 184, 0.4)")}
          linkWidth={(link) => link.value}
          nodeLabel="label"
          backgroundColor="#f8fafc" // Light Theme Background
          onNodeDragEnd={(node) => {
            // Pin nodes after dragging
            node.fx = node.x;
            node.fy = node.y;
          }}
        />
      )}
      
      {/* Overlay Legend */}
      <div className="absolute top-4 left-4 bg-white/90 backdrop-blur border border-gray-200 shadow-sm p-4 rounded-lg">
        <h4 className="text-gray-900 font-semibold text-sm mb-3">Graph Legend</h4>
        <div className="space-y-2 text-xs">
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-500"></div><span className="text-gray-600">Flagged User</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-red-700"></div><span className="text-gray-600">Shared IP/Device</span></div>
          <div className="flex items-center gap-2"><div className="w-3 h-3 rounded-full bg-blue-500"></div><span className="text-gray-600">Legit User</span></div>
        </div>
      </div>
    </div>
  );
}
