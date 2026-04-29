"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Button } from "../ui/Button";
import { Hexagon } from "lucide-react";

export function Header() {
  const pathname = usePathname();
  if (pathname?.startsWith("/bankx")) return null;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white/80 backdrop-blur-md">
      <div className="container mx-auto px-4 md:px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center text-white">
            <Hexagon size={20} fill="currentColor" />
          </div>
          <span className="font-bold text-xl tracking-tight text-gray-900">
            VerifyX AI <span className="text-accent">Admin SOC</span>
          </span>
        </Link>
        
        <nav className="hidden md:flex gap-8 items-center text-sm font-medium text-gray-600">
          <Link href="#" className="hover:text-accent transition-colors">Markets</Link>
          <Link href="#" className="hover:text-accent transition-colors">Trade</Link>
          <Link href="#" className="hover:text-accent transition-colors">Earn</Link>
          <Link href="#" className="hover:text-accent transition-colors">Learn</Link>
        </nav>
        
        <div className="flex items-center gap-3">
          <Link href="/onboard">
            <Button variant="secondary" className="hidden md:flex">Log In</Button>
          </Link>
          <Link href="/onboard">
            <Button variant="primary">Create Account</Button>
          </Link>
        </div>
      </div>
    </header>
  );
}
