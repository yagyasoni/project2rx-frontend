"use client";

import React, { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import Sidebar from "@/components/Sidebar";
import AuditWizard from "./AuditWizard";
import Loading from "./loading";

import {
  ArrowRight,
  ArrowLeft,
  ClipboardList,
  BarChart3,
  FileSearch,
  Pill,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import ProtectedRoute from "@/components/ProtectedRoute";
import { trackEvent } from "@/lib/gtm";

const reportTypes = [
  {
    id: "inventory",
    label: "INVENTORY",
    sublabel: "Report",
    icon: ClipboardList,
    color: "bg-purple-100",
    iconColor: "text-purple-600",
    description:
      "Track and audit your pharmacy inventory with detailed compliance reports.",
  },
  {
    id: "drug-lookup",
    label: "DRUG LOOKUP",
    sublabel: "Search",
    icon: Pill,
    color: "bg-teal-100",
    iconColor: "text-teal-600",
    description:
      "Search drug variants, NDC codes, and insurance paid averages across the AuditProRx community.",
  },
  {
    id: "aberrant",
    label: "ABERRANT",
    sublabel: "Report",
    icon: FileSearch,
    color: "bg-amber-100",
    iconColor: "text-amber-600",
    description:
      "Identify unusual patterns and flag aberrant dispensing activities.",
  },
];

export default function BatchRxDashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedReport, setSelectedReport] = useState<string | null>(null);
  const [activePanel, setActivePanel] = useState<string | null>(null);
  const [view, setView] = useState(false);
  const [initialStep, setInitialStep] = useState<number>(1);
  const [initialAuditId, setInitialAuditId] = useState<string | null>(null);

  const searchParams = useSearchParams();
  const router = useRouter();

  // Stripe redirects here with ?payment=success — record the purchase once,
  // then strip the query so a refresh does not count it again.
  useEffect(() => {
    if (searchParams.get("payment") !== "success") return;
    let checkout: { plan?: string; value?: number; trial?: boolean } = {};
    try {
      checkout = JSON.parse(localStorage.getItem("pendingCheckout") || "{}");
      localStorage.removeItem("pendingCheckout");
    } catch {
      /* ignore */
    }
    // The code from a referral link has done its job now (it is kept until
    // here so that leaving the payment page does not lose it).
    try {
      localStorage.removeItem("referralCode");
    } catch {
      /* ignore */
    }
    const sessionId = searchParams.get("session_id") || undefined;
    trackEvent({
      event: "purchase",
      transaction_id: sessionId,
      event_id: sessionId, // matches the webhook's Meta CAPI event_id
      plan_name: checkout.plan || "unknown",
      value: checkout.trial ? 0 : checkout.value || 0,
      currency: "USD",
      is_trial: !!checkout.trial,
    });
    router.replace("/Mainpage");
  }, [searchParams, router]);

  useEffect(() => {
    const auditId = searchParams.get("auditId");
    const step = searchParams.get("step");

    if (auditId && (step === "inventory" || step === "wholesaler")) {
      localStorage.setItem("auditId", auditId);
      setInitialAuditId(auditId);
      setInitialStep(step === "inventory" ? 3 : 4);
      setView(true);
    }
  }, [searchParams]);

  const selectedData = reportTypes.find((r) => r.id === selectedReport);

  // Only "inventory" and "drug-lookup" are active for now
  const isReportActive = (id: string) =>
    id === "inventory" || id === "drug-lookup";

  const handleCardClick = (id: string) => {
    if (!isReportActive(id)) return;
    setSelectedReport(id);
  };

  const handleStart = () => {
    if (!selectedReport) return;

    // Drug Lookup has its own page — navigate directly
    if (selectedReport === "drug-lookup") {
      router.push("/DrugLookup");
      return;
    }

    // Inventory goes through the audit wizard flow
    setView(true);
  };

  return (
    <ProtectedRoute role="user">
      <Suspense fallback={<Loading />}>
        <div className="flex h-screen bg-background">
          {/* Sidebar */}
          <Sidebar
            sidebarOpen={sidebarOpen}
            setSidebarOpen={setSidebarOpen}
            activePanel={activePanel}
            setActivePanel={setActivePanel}
          />

          {/* MAIN */}
          <main className="flex-1 overflow-auto bg-muted/30 flex">
            <div className="flex-1 flex flex-col items-center justify-center p-8">
              {!view ? (
                <>
                  {/* Title */}
                  <motion.div
                    initial={{ opacity: 0, y: -20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.5 }}
                    className="text-center mb-12"
                  >
                    <h1 className="text-3xl md:text-4xl font-bold text-foreground mb-3">
                      Select a Report to Get Started
                    </h1>

                    <p className="text-muted-foreground text-base">
                      Features that streamline your pharmacy audit compliance.
                    </p>
                  </motion.div>

                  {/* Report Cards */}
                  <div className="flex flex-wrap justify-center gap-6 mb-10 max-w-3xl">
                    {reportTypes.map((report, index) => {
                      const active = isReportActive(report.id);
                      return (
                        <motion.div
                          key={report.id}
                          initial={{ opacity: 0, y: 30 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{ duration: 0.4, delay: index * 0.1 }}
                        >
                          <Card
                            onClick={() => handleCardClick(report.id)}
                            className={`w-48 relative overflow-hidden p-6 flex flex-col items-center gap-4 transition-all duration-300 border-2 ${
                              !active
                                ? "cursor-not-allowed opacity-70 border-border bg-card"
                                : selectedReport === report.id
                                  ? "cursor-pointer shadow-lg scale-105 bg-card border-teal-400"
                                  : "cursor-pointer border-border bg-card hover:border-gray-400 hover:shadow-lg"
                            }`}
                          >
                            {/* Coming Soon Overlay */}
                            {!active && (
                              <div className="absolute inset-0 bg-background/60 backdrop-blur-[2px] z-10 flex items-center justify-center">
                                <span className="bg-muted text-muted-foreground text-xs font-semibold px-3 py-1 rounded-full border border-border">
                                  Coming Soon
                                </span>
                              </div>
                            )}

                            <div
                              className={`w-14 h-14 ${report.color} rounded-xl flex items-center justify-center`}
                            >
                              <report.icon
                                className={`w-7 h-7 ${report.iconColor}`}
                              />
                            </div>

                            <div className="text-center">
                              <p className="font-bold text-sm text-foreground tracking-wide">
                                {report.label}
                              </p>

                              <p className="text-muted-foreground text-sm">
                                {report.sublabel}
                              </p>
                            </div>
                          </Card>
                        </motion.div>
                      );
                    })}
                  </div>

                  {/* Description */}
                  <AnimatePresence mode="wait">
                    {selectedData && (
                      <motion.p
                        key={selectedData.id}
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="text-muted-foreground text-sm text-center mb-8 max-w-md"
                      >
                        {selectedData.description}
                      </motion.p>
                    )}
                  </AnimatePresence>

                  {/* Start Button */}
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 0.5 }}
                  >
                    <Button
                      onClick={handleStart}
                      disabled={!selectedReport}
                      className="px-10 py-3 bg-foreground text-background hover:bg-foreground/90 font-semibold rounded-lg gap-2 disabled:opacity-40"
                    >
                      Start
                      <ArrowRight className="w-4 h-4" />
                    </Button>
                  </motion.div>
                </>
              ) : (
                <AuditWizard
                  initialStep={initialStep}
                  initialAuditId={initialAuditId}
                />
              )}
            </div>

            {/* RIGHT PANEL */}
            {activePanel && (
              <div className="w-80 bg-white border-l border-gray-200 p-6 overflow-y-auto">
                {activePanel === "support" && (
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                      Customer Support
                    </h2>
                    <p className="text-sm text-gray-600">Call: 777-777-7777</p>
                  </div>
                )}

                {activePanel === "account" && (
                  <div>
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">
                      Account Information
                    </h2>
                    <p className="text-sm text-gray-600">
                      United Drugs Pharmacy
                    </p>
                  </div>
                )}
              </div>
            )}
          </main>
        </div>
      </Suspense>
    </ProtectedRoute>
  );
}