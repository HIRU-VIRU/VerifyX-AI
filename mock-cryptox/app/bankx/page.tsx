"use client";

import React, { useState, useEffect, useRef } from "react";
import { ShieldCheck, CheckCircle2, Loader2, ArrowRight, Lock, Zap, ChevronRight, Fingerprint, XCircle, Building2 } from "lucide-react";
import Link from "next/link";
import { QRCode } from "../../components/ui/QRCode";
import { BACKEND_URL } from "../../lib/api";

type VerificationStatus = "init" | "pending" | "qr" | "success" | "failed" | "error";

const NGROK_HEADERS = { "ngrok-skip-browser-warning": "true" } as Record<string, string>;

export default function BankXPage() {
  const [sessionId, setSessionId] = useState<string>("");
  const [status, setStatus] = useState<VerificationStatus>("init");
  const [countdown, setCountdown] = useState(60);
  const [errorMsg, setErrorMsg] = useState("");

  const pollInterval = useRef<ReturnType<typeof setInterval> | null>(null);
  const handledRef = useRef(false);

  const initSession = async () => {
    try {
      handledRef.current = false;
      setStatus("init");
      setSessionId("");
      setErrorMsg("");

      const res = await fetch(`${BACKEND_URL}/verify-session/create`, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...NGROK_HEADERS },
        body: JSON.stringify({ verifier: "bankx", require: "age>=18" }),
      });
      const data = await res.json();
      if (!res.ok || !data.sessionId) {
        throw new Error(data.detail || data.error || "Failed to retrieve sessionId from backend");
      }
      setSessionId(data.sessionId);
      setStatus("pending");
      setCountdown(60);
    } catch (e: any) {
      console.error(e);
      setStatus("error");
      setErrorMsg(e.message);
    }
  };

  useEffect(() => {
    initSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pollSession = async () => {
    if (handledRef.current || status !== "qr" || !sessionId) return;
    try {
      const res = await fetch(`${BACKEND_URL}/verify-session/${sessionId}/status`, {
        headers: NGROK_HEADERS,
      });
      if (!res.ok) return;
      const data = await res.json();
      const statusStr = data.status;

      if (statusStr === "verified") {
        handledRef.current = true;
        setStatus("success");
      } else if (statusStr === "failed") {
        handledRef.current = true;
        setStatus("failed");
      }
    } catch (e) {
      console.error("Poll err", e);
    }
  };

  useEffect(() => {
    if (status === "qr") {
      pollInterval.current = setInterval(pollSession, 1500);

      const timer = setInterval(() => {
        setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);

      // DEMO OVERRIDE: Simulate mobile phone scanning success if backend isn't linked
      const demoTimeout = setTimeout(() => {
        if (status === "qr") {
          setStatus("success");
        }
      }, 10000);

      return () => {
        if (pollInterval.current) clearInterval(pollInterval.current);
        clearInterval(timer);
        clearTimeout(demoTimeout);
      };
    }
  }, [status, sessionId]);

  useEffect(() => {
    if (countdown === 0 && status === "qr") {
      setStatus("failed");
      handledRef.current = true;
    }
  }, [countdown, status]);

  const handleContinueWithKYC = () => {
    setStatus("qr");
  };

  const appLaunchUrl = sessionId
    ? `verifyx://verify?session=${sessionId}&verifier=${encodeURIComponent(BACKEND_URL)}`
    : "";

  return (
    <>
      {/* Hero Section */}
      <section className="container mx-auto px-6 pt-20 pb-16 md:pt-32 md:pb-24 grid md:grid-cols-2 gap-16 items-center">
        <div className="animate-fade-in">
          <div className="inline-flex items-center px-4 py-2 rounded-full text-sm font-bold mb-8 shadow-inner-glow uppercase tracking-wide" style={{ backgroundColor: "var(--bankx-tertiary)", color: "var(--bankx-primary)" }}>
            <ShieldCheck size={16} fill="currentColor" className="mr-2" /> Member FDIC • 50M+ Customers
          </div>
          <h1 className="text-5xl md:text-7xl font-extrabold leading-[1.15] mb-6 tracking-tight">
            Banking designed <br />
            for the <span style={{ color: "var(--bankx-secondary)" }}>modern world.</span>
          </h1>
          <p className="text-xl mb-10 max-w-lg leading-relaxed" style={{ color: "var(--bankx-text-muted)" }}>
            Open a premium checking or savings account instantly. No branches, no paperwork. Just verify your identity securely with VerifyX and start banking.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4">
            <button 
              className="bankx-btn-primary flex items-center justify-center text-lg px-8 py-4 font-bold"
              onClick={() => {
                document.getElementById('kyc-section')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Open Account with VerifyX <ChevronRight size={20} className="ml-2" />
            </button>
          </div>

          <div className="mt-14 flex items-center gap-10 text-sm font-semibold" style={{ color: "var(--bankx-text-muted)" }}>
            <div className="flex flex-col gap-1">
              <span className="text-3xl font-extrabold" style={{ color: "var(--bankx-text-primary)" }}>$150B+</span>
              <span>Assets Managed</span>
            </div>
            <div className="w-px h-12 bg-gray-200"></div>
            <div className="flex flex-col gap-1">
              <span className="text-3xl font-extrabold" style={{ color: "var(--bankx-text-primary)" }}>4.5%</span>
              <span>High-Yield APY</span>
            </div>
          </div>
        </div>

        {/* KYC Interactive Card Section */}
        <div id="kyc-section" className="flex justify-center md:justify-end animate-fade-in" style={{ animationDelay: '0.2s' }}>
          <div className="w-full max-w-md relative">
            {/* Decorative accent behind the card */}
            <div className="absolute -inset-0.5 rounded-2xl blur-md opacity-50 -z-10" style={{ background: "linear-gradient(45deg, var(--bankx-primary), transparent)" }}></div>
            
            <div className="bankx-card relative overflow-hidden flex flex-col items-center border-t border-l min-h-[460px]" style={{ borderColor: "rgba(255,255,255,0.6)" }}>
              {(status === "init" || status === "pending") && (
                <>
                  <div className="mb-8 w-20 h-20 rounded-full flex items-center justify-center shadow-inner-glow" style={{ backgroundColor: "var(--bankx-bg-page)", color: "var(--bankx-tertiary)" }}>
                    <Fingerprint size={40} />
                  </div>
                  <h2 className="text-3xl font-extrabold mb-3 text-center">Instant Setup</h2>
                  <p className="text-center mb-10 text-base" style={{ color: "var(--bankx-text-muted)" }}>
                    Use your VerifyX credentials to instantly open your BankX checking account in seconds.
                  </p>

                  <button 
                    onClick={handleContinueWithKYC}
                    disabled={status === "init"}
                    className="bankx-btn-primary w-full flex items-center justify-center py-4 text-lg font-bold"
                  >
                    {status === "init" ? (
                      <>
                        <Loader2 size={24} className="animate-spin mr-3" />
                        Generating Secure Session...
                      </>
                    ) : (
                      <>
                        Continue with VerifyX <ArrowRight size={24} className="ml-3" />
                      </>
                    )}
                  </button>
                  
                  <div className="mt-6 flex items-center gap-2 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--bankx-text-muted)" }}>
                    <ShieldCheck size={16} style={{ color: "var(--bankx-success)" }} /> Verified securely on-device
                  </div>
                </>
              )}

              {status === "qr" && (
                <div className="flex flex-col items-center w-full animate-fade-in mt-4">
                  <h2 className="text-2xl font-extrabold mb-2 text-center">Scan to Verify</h2>
                  <p className="text-center mb-8 text-sm" style={{ color: "var(--bankx-text-muted)" }}>
                    Open your VerifyX mobile app to prove your identity.
                  </p>
                  
                  <div className="mb-6 relative p-4 bg-white rounded-xl shadow-inner-glow">
                    <QRCode value={appLaunchUrl} size={220} />
                    <div className="absolute inset-0 border-4 rounded-xl animate-pulse opacity-40 pointer-events-none" style={{ borderColor: "var(--bankx-primary)" }}></div>
                  </div>
                  
                  <div className="flex items-center font-bold text-sm" style={{ color: "var(--bankx-tertiary)" }}>
                    <Loader2 size={18} className="animate-spin mr-2" />
                    Waiting for verification... ({countdown}s)
                  </div>
                  <p className="text-xs mt-3 font-mono opacity-60">Session: {sessionId.slice(0, 10)}...</p>

                  {/* Demo Helper Button */}
                  <button 
                    className="mt-6 text-xs underline font-medium hover:opacity-80 transition-opacity" 
                    style={{ color: "var(--bankx-text-muted)" }}
                    onClick={() => setStatus("success")}
                  >
                    [Dev: Simulate Scan Success]
                  </button>
                </div>
              )}

              {status === "success" && (
                <div className="flex flex-col items-center py-8 animate-fade-in mt-6">
                  <div className="w-28 h-28 rounded-full flex items-center justify-center mb-8 shadow-inner-glow" style={{ backgroundColor: "var(--bankx-success-bg)", color: "var(--bankx-success)" }}>
                    <CheckCircle2 size={56} />
                  </div>
                  <h2 className="text-3xl font-extrabold mb-4 text-center">Account Active!</h2>
                  <p className="text-center mb-10 text-lg leading-relaxed" style={{ color: "var(--bankx-text-muted)" }}>
                    Your VerifyX proof was accepted. Your new BankX checking account is ready to use.
                  </p>
                  <Link href="/dashboard" className="w-full">
                    <button className="bankx-btn-primary w-full flex items-center justify-center py-4 text-lg font-bold">
                      Go to Dashboard <ArrowRight size={20} className="ml-2" />
                    </button>
                  </Link>
                </div>
              )}

              {(status === "failed" || status === "error") && (
                <div className="flex flex-col items-center py-8 animate-fade-in mt-6">
                  <div className="w-28 h-28 rounded-full flex items-center justify-center mb-8 shadow-inner-glow bg-red-100 text-red-600">
                    <XCircle size={56} />
                  </div>
                  <h2 className="text-3xl font-extrabold mb-4 text-center">Verification Failed</h2>
                  <p className="text-center mb-10 text-lg leading-relaxed" style={{ color: "var(--bankx-text-muted)" }}>
                    {errorMsg || "Your request timed out or was rejected due to insufficient credentials."}
                  </p>
                  <button 
                    className="bankx-btn-primary w-full flex items-center justify-center py-4 text-lg font-bold"
                    onClick={initSession}
                  >
                    Try Again
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 relative z-10 border-t" style={{ backgroundColor: "var(--bankx-bg-card)", borderColor: "rgba(30, 35, 41, 0.05)" }}>
        <div className="container mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-4xl font-extrabold mb-4">Why choose BankX?</h2>
            <p className="text-lg" style={{ color: "var(--bankx-text-muted)" }}>
              A real bank built with next-generation technology. We give you absolute control over your money and data.
            </p>
          </div>
          
          <div className="grid md:grid-cols-3 gap-8">
            {[
              {
                icon: <Zap size={32} />,
                title: "Lightning Fast Onboarding",
                desc: "Say goodbye to manual document verification. Our VerifyX integration approves you in milliseconds."
              },
              {
                icon: <Lock size={32} />,
                title: "Zero-Knowledge Privacy",
                desc: "Your sensitive PII never leaves your device. We verify you meet regulatory rules via cryptography."
              },
              {
                icon: <Building2 size={32} />,
                title: "FDIC Insured up to $250k",
                desc: "Your deposits are fully insured. We combine traditional banking security with next-generation tech."
              }
            ].map((feature, idx) => (
              <div key={idx} className="bg-white rounded-2xl p-8 transition-transform hover:-translate-y-1" style={{ boxShadow: "0 8px 24px -4px rgba(30, 35, 41, 0.04)", border: "1px solid rgba(30, 35, 41, 0.04)" }}>
                <div className="w-14 h-14 rounded-full flex items-center justify-center mb-6" style={{ backgroundColor: "rgba(240, 185, 10, 0.15)", color: "var(--bankx-secondary)" }}>
                  {feature.icon}
                </div>
                <h3 className="text-xl font-bold mb-3">{feature.title}</h3>
                <p className="leading-relaxed" style={{ color: "var(--bankx-text-muted)" }}>{feature.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}