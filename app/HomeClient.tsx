"use client";

import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Check,
  ChevronDown,
  CircleDollarSign,
  ClipboardList,
  Clock,
  DollarSign,
  Download,
  FileSpreadsheet,
  FileText,
  HelpCircle,
  Home,
  LifeBuoy,
  Lock,
  Monitor,
  Network,
  Phone,
  Search,
  SearchCode,
  Settings2,
  Shield,
  ShieldCheck,
  Star,
  TimerReset,
  User as UserIcon,
  Users,
  X
} from "lucide-react";

import Footer from "@/components/footer";
import { BOOKING_URL } from "@/components/marketing/marketing-ui";
import Navbar from "@/components/navbar";
import { trackEvent } from "@/lib/gtm";
import axios from "axios";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import "./landing.css";

const plans = [
  {
    id: "base",
    name: "Base",
    price: "$99",
    period: "/month",
    trial: "14-day free trial included",
    description:
      "Core audit reconciliation and reporting for independent pharmacies.",
    features: [
      "Automated audit reconciliation",
      "Unlimited inventory audits",
      "Audit-ready report exports",
      "BIN / PCN / Group lookup",
      "Step-by-step compliance guide",
    ],
    highlighted: false,
  },
  {
    id: "professional",
    name: "Professional",
    price: "$249",
    period: "/month",
    trial: "14-day free trial included",
    badge: "Most Popular",
    description:
      "Everything in Base, plus real-time visibility and group reporting.",
    features: [
      "Everything in Base",
      "Live inventory visibility",
      "Multi-pharmacy group reporting",
      "Advanced dispensing insights",
      "Continuous data sync",
    ],
    highlighted: true,
  },
  {
    id: "full_access",
    name: "Full Access",
    price: "$399",
    period: "/month",
    trial: "14-day free trial included",
    badge: "Best Value",
    savings: "Pays for itself with a single recovered chargeback",
    valueNote: "All premium modules included — Drug Lookup, Leads",
    description:
      "The complete AuditProRx suite — every compliance, lookup, and growth module.",
    features: [
      "Everything in Professional",
      "Full Drug Lookup system",
      // "Complete NDC database",
      "Pharmacy growth leads",
      "Priority support",
    ],
    highlighted: true,
  },
];

const testimonials = [
  {
    quote:
      "AuditProRx has really streamlined how we handle audits. It saves us time and helps us stay more organized.",
    initials: "DR",
    name: "Dr. Ruman",
    role: "Pharmacy Owner",
    gradient: "from-blue-400 to-cyan-300",
  },
  {
    quote:
      "Managing documentation and claims has become much easier. The system is simple and very efficient.",
    initials: "IA",
    name: "Dr. Irfan",
    role: "Pharmacy Owner",
    gradient: "from-cyan-300 to-cyan-500",
  },
  {
    quote:
      "The workflow is smooth and easy to follow. It's a helpful tool for improving our overall audit process.",
    initials: "KA",
    name: "Dr. Khilat",
    role: "Pharmacy Owner",
    gradient: "from-pink-300 to-rose-400",
  },
];

// Global animations styles
const animationStyles = `
  @keyframes fadeInUp {
    from {
      opacity: 0;
      transform: translateY(20px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }

  @keyframes slideInLeft {
    from {
      opacity: 0;
      transform: translateX(-20px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes slideInRight {
    from {
      opacity: 0;
      transform: translateX(20px);
    }
    to {
      opacity: 1;
      transform: translateX(0);
    }
  }

  @keyframes scaleIn {
    from {
      opacity: 0;
      transform: scale(0.95);
    }
    to {
      opacity: 1;
      transform: scale(1);
    }
  }

  @keyframes horizontalScroll {
    0% {
      transform: translateX(0);
    }
    100% {
      transform: translateX(-50%);
    }
  }

  @keyframes pulseGlow {
    0%, 100% {
      box-shadow: 0 0 20px rgba(34, 197, 94, 0.3);
    }
    50% {
      box-shadow: 0 0 40px rgba(34, 197, 94, 0.6);
    }
  }

  .animate-fadeInUp {
    animation: fadeInUp 0.6s ease-out forwards;
  }

  .animate-slideInLeft {
    animation: slideInLeft 0.6s ease-out forwards;
  }

  .animate-slideInRight {
    animation: slideInRight 0.6s ease-out forwards;
  }

  .animate-scaleIn {
    animation: scaleIn 0.6s ease-out forwards;
  }

  .animate-horizontalScroll {
    animation: horizontalScroll 20s linear infinite;
  }

  .animate-pulseGlow {
    animation: pulseGlow 2s ease-in-out infinite;
  }

  @keyframes floatY {
    0%, 100% { transform: translateY(0); }
    50% { transform: translateY(-12px); }
  }

  .animate-floatY {
    animation: floatY 6s ease-in-out infinite;
  }

  @keyframes blobPulse {
    0%, 100% { opacity: 0.55; transform: scale(1); }
    50% { opacity: 0.9; transform: scale(1.08); }
  }

  .animate-blobPulse {
    animation: blobPulse 6s ease-in-out infinite;
  }

  @keyframes textShimmer {
    0% { background-position: -200% center; }
    100% { background-position: 200% center; }
  }

  .text-shimmer {
    background: linear-gradient(90deg, #71717a 0%, #fafafa 50%, #71717a 100%);
    background-size: 200% auto;
    -webkit-background-clip: text;
    background-clip: text;
    -webkit-text-fill-color: transparent;
    color: transparent;
    animation: textShimmer 4s linear infinite;
  }

  .stagger-0 { animation-delay: 0s; }
  .stagger-1 { animation-delay: 0.1s; }
  .stagger-2 { animation-delay: 0.2s; }
  .stagger-3 { animation-delay: 0.3s; }
  .stagger-4 { animation-delay: 0.4s; }
  .stagger-5 { animation-delay: 0.5s; }
  .stagger-6 { animation-delay: 0.6s; }
  .stagger-7 { animation-delay: 0.7s; }
  .stagger-8 { animation-delay: 0.8s; }
  .stagger-9 { animation-delay: 0.9s; }
  .stagger-10 { animation-delay: 1s; }

  .marquee-wrapper {
    overflow: hidden;
  }

  .marquee-content {
    display: flex;
    gap: 1.5rem;
    width: max-content;
  }

  .marquee-content.animate {
    animation: horizontalScroll 20s linear infinite;
  }

  .expandable-content {
    max-height: 0;
    overflow: hidden;
    transition: max-height 0.3s ease-out;
  }

  .expandable-content.expanded {
    max-height: 500px;
  }

  /* Scroll-reveal: lines/components appear one after another as the section enters the viewport */
  .reveal-on-scroll {
  opacity: 0;
  transform: translateY(24px);
  transition: opacity 0.7s ease-out, transform 0.7s ease-out;
  will-change: opacity, transform;
  pointer-events: none;
}
.reveal-on-scroll.in-view {
  opacity: 1;
  transform: translateY(0);
  pointer-events: auto;
}

  /* Hide the scrollbar gutter inside the FAQ panel so no vertical scroller
     hint flashes when the last question expands, while keeping it scrollable. */
  .no-scrollbar {
    scrollbar-width: none;        /* Firefox */
    -ms-overflow-style: none;     /* IE/Edge */
  }
  .no-scrollbar::-webkit-scrollbar {
    width: 0;
    height: 0;
    display: none;                /* Chrome/Safari */
  }

  /* Global selection + cursor rules */
  .no-select,
  .no-select * {
    -webkit-user-select: none;
    -moz-user-select: none;
    -ms-user-select: none;
    user-select: none;
    -webkit-tap-highlight-color: transparent;
  }
  .no-select input,
  .no-select textarea,
  .no-select [contenteditable="true"],
  .allow-select,
  .allow-select * {
    -webkit-user-select: text;
    user-select: text;
  }
  button,
  a,
  [role="button"],
  .cursor-pointer {
    cursor: pointer;
  }
`;

const Pill = ({ children }: { children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-xs tracking-wider text-muted-foreground uppercase animate-fadeInUp stagger-0">
    <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/70" />
    {children}
  </span>
);

const Logo = () => (
  <div className="flex items-center">
    <div className="relative h-30 w-40 shrink-0">
      <a href="/">
        <Image
          src="/brand/l1.png"
          alt="AuditProRx"
          fill
          priority
          sizes="160px"
          className="object-contain object-left"
        />
      </a>
    </div>
  </div>
);

// Counter Component
const Counter = ({
  target,
  suffix = "",
}: {
  target: number;
  suffix?: string;
}) => {
  const [count, setCount] = useState(0);

  useEffect(() => {
    let start = 0;
    const end = target;
    const duration = 2000;
    const increment = end / (duration / 16);

    const timer = setInterval(() => {
      start += increment;
      if (start >= end) {
        setCount(end);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);

    return () => clearInterval(timer);
  }, [target]);

  return (
    <span>
      {count}
      {suffix}
    </span>
  );
};

// Contact Modal Component
const ContactModal = ({
  isOpen,
  onClose,
  email,
  phone,
}: {
  isOpen: boolean;
  onClose: () => void;
  email: string;
  phone: string;
}) => {
  if (!isOpen) return null;

  const copyToClipboard = (text: string, type: string) => {
    navigator.clipboard.writeText(text);
  };

  return (
    <div className="fixed inset-0 z-50 mt-12 flex items-center justify-center bg-black/50 p-4 backdrop-blur-md">
      <div className="relative w-full max-w-md overflow-hidden rounded-lg border border-white/10 bg-[#0B0B0F]/95 shadow-[0_20px_80px_rgba(0,0,0,0.65)] animate-scaleIn">
        {/* Ambient Glow */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-24 right-[-60px] h-56 w-56 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="absolute bottom-[-100px] left-[-80px] h-56 w-56 rounded-full bg-emerald-500/10 blur-3xl" />
        </div>

        {/* Header */}
        <div className="relative flex items-start justify-between border-b border-white/10 px-6 py-5">
          <div>
            <h3 className="text-xl font-semibold tracking-tight">
              Contact Support
            </h3>

            <p className="text-xs text-muted-foreground">
              Fastest way to reach our team
            </p>
          </div>

          <button
            onClick={onClose}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/10 bg-white/[0.03] text-zinc-400 transition-all duration-200 hover:bg-white/[0.06] hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="relative space-y-4 p-6">
          {/* WhatsApp */}
          {/* <div className="flex-col-2 gap-4 flex"> */}
          <a
            href={`https://wa.me/${phone.replace(/\D/g, "")}?text=${encodeURIComponent(
              `Hi Fahad,

I would like to get in touch regarding AuditProRx.

Please let me know a convenient time to connect.

Thank you.`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex items-center gap-4 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] p-4 transition-all duration-300 hover:border-emerald-500/30 hover:bg-emerald-500/[0.08]"
          >
            <div className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />
            </div>

            {/* <div className="relative grid h-14 w-14 place-items-center rounded-2xl border border-emerald-500/20 bg-emerald-500/10">
              <Phone className="h-6 w-6 text-emerald-400" />
            </div> */}

            <div className="relative flex-1">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
                WhatsApp &bull;
              </span>{" "}
              <span className="mt-1 text-sm font-semibold text-white">
                {phone}
              </span>
              <p className="mt-1 text-xs text-zinc-400">
                Instant support & quick responses
              </p>
            </div>

            <div className="relative opacity-60 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
              <svg
                className="h-5 w-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </div>
          </a>
          {/* <a
              href={`https://wa.me/${"+1 (201) 490-0776".replace(/\D/g, "")}?text=${encodeURIComponent(
                `Hi Fahad,

I would like to get in touch regarding AuditProRx.

Please let me know a convenient time to connect.

Thank you.`,
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group relative flex items-center gap-4 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] p-4 transition-all duration-300 hover:border-emerald-500/30 hover:bg-emerald-500/[0.08]"
            >
              <div className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-emerald-500/10 blur-2xl" />
              </div>


              <div className="relative flex-1">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
                  WhatsApp &bull;
                </span>{" "}
                <span className="mt-1 text-sm font-semibold text-white">
                  +1 (201) 490-0776
                </span>
              </div>

              <div className="relative opacity-60 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
                <svg
                  className="h-5 w-5 text-white"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M13 7l5 5m0 0l-5 5m5-5H6"
                  />
                </svg>
              </div>
            </a> */}
          {/* </div> */}

          {/* Gmail */}
          <a
            href={`https://mail.google.com/mail/?view=cm&fs=1&to=${email}&su=${encodeURIComponent(
              "AuditProRx Inquiry",
            )}&body=${encodeURIComponent(
              `Hi Fahad,

I wanted to get in touch regarding AuditProRx and had a few questions.

Looking forward to your response.

Best regards,`,
            )}`}
            target="_blank"
            rel="noopener noreferrer"
            className="group relative flex items-center gap-4 overflow-hidden rounded-lg border border-white/10 bg-white/[0.03] p-4 transition-all duration-300 hover:border-blue-500/30 hover:bg-blue-500/[0.08]"
          >
            <div className="absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100">
              <div className="absolute right-0 top-0 h-32 w-32 rounded-full bg-blue-500/10 blur-2xl" />
            </div>
            {/*
            <div className="relative grid h-14 w-14 place-items-center rounded-2xl border border-blue-500/20 bg-blue-500/10">
              <FileText className="h-6 w-6 text-blue-400" />
            </div> */}

            <div className="relative flex-1">
              <span className="text-xs font-semibold uppercase tracking-[0.18em] text-white">
                Gmail &bull;
              </span>{" "}
              <span className="mt-1 text-sm font-semibold text-white">
                {email}
              </span>
              <p className="mt-1 text-xs text-zinc-400">
                Best for detailed discussions
              </p>
            </div>

            <div className="relative opacity-60 transition-all duration-300 group-hover:translate-x-1 group-hover:opacity-100">
              <svg
                className="h-5 w-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M13 7l5 5m0 0l-5 5m5-5H6"
                />
              </svg>
            </div>
          </a>

          {/* Footer Note */}
          {/* <div className="rounded-2xl border border-white/10 bg-white/[0.03] px-4 py-3"> */}
          <p className="text-center text-xs leading-relaxed text-zinc-400">
            Typically responds within a few business hours.
          </p>
          {/* </div> */}
        </div>

        {/* Footer */}
        <div className="relative border-t border-white/10 p-6">
          <button
            onClick={onClose}
            className="w-full rounded-lg bg-white px-4 py-3 text-sm font-semibold text-black transition-all duration-300 hover:scale-[1.01] hover:bg-zinc-200 active:scale-[0.99]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export default function Index() {
  const [stats, setStats] = useState([
    ["0", "+", "Verified BIN-PCN-GROUP Intelligence"],
    ["0", "+", "Audits Generated"],
    ["0", "+", "Active Pharmacies"],
    ["100", "%", "HIPAA Compliant"],
  ]);
  const currentYear = new Date().getFullYear();
  const [expandedAddOns, setExpandedAddOns] = useState<{
    [key: string]: boolean;
  }>({
    base: false,
  });
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeDashTab, setActiveDashTab] = useState<
    "inventory-reports" | "drug-lookup" | "inventory-view" | "leads"
  >("inventory-reports");
  const navLinks = [
    { label: "Capabilities", href: "#features" },
    { label: "Drug Intelligence", href: "#drug-lookup" },
    { label: "Audit Reports", href: "#audit-reports" },
    { label: "Inventory Exchange", href: "#inventory-view" },
    { label: "Reimbursement Leads", href: "#leads" },
    { label: "Pricing", href: "#pricing" },
    { label: "Support", href: "#support" },
  ];
  const [isFaqOpen, setIsFaqOpen] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState<number | null>(0);
  const faqs = [
    {
      q: "What is AuditProRx?",
      a: "AuditProRx is a pharmacy audit compliance platform for independent pharmacies. It reconciles your inventory against wholesaler purchase invoices by NDC, identifies the PBM behind each claim, and generates audit-ready reports that show exactly where revenue is at risk.",
    },
    {
      q: "How fast can my pharmacy get started?",
      a: "Most pharmacies are onboarded in minutes. Upload your inventory CSV, set the audit date range, add your wholesaler files, and AuditProRx generates a compliance-ready audit report.",
    },
    {
      q: "Which pharmacy systems and wholesalers are supported?",
      a: "AuditProRx works with PrimeRx pharmacy management system exports and ingests standard invoice CSVs from McKesson, AXIA, Kinray, and Anda. Header formats differ between wholesalers, so AuditProRx normalizes them automatically — upload the file exactly as you downloaded it.",
    },
    {
      q: "Is AuditProRx HIPAA compliant?",
      a: "Yes. AuditProRx is built with enterprise-grade security and HIPAA-aligned practices. Patient data is encrypted in transit and at rest, and access is controlled with role-based permissions across your team.",
    },
    {
      q: "How does pricing work?",
      a: "AuditProRx is a month-to-month subscription with no long-term contract. Base is $99 per month, Professional is $249 per month, and Full Access is $399 per month. You can cancel at any time.",
    },
    {
      q: "Is there a free trial?",
      a: "Yes. Every plan starts with a 14-day free trial, applied automatically at checkout the first time you subscribe. No code is needed. You can also create a free account first and try the platform before choosing a plan.",
    },
    {
      q: "How does the PBM lookup work?",
      a: "Each claim carries a BIN, PCN, and Group code. AuditProRx resolves those codes against a maintained master reference sheet to name the PBM behind the claim, which lets your report group financial impact by payer instead of by raw code. Where a match resolves on BIN alone, confirm the PCN and Group before acting on it.",
    },
    {
      q: "How do I reach support?",
      a: "Email support@auditprorx.com, message us on WhatsApp at +1 (201) 490-0776, or book a consultation. We typically respond within a few business hours.",
    },
  ];
  const contactEmail = "support@auditprorx.com";
  const contactPhone = "+1 (201) 490-0776"; // Replace with actual phone number

  const fetchStats = async () => {
    try {
      const response = await axios.get(
        `${process.env.NEXT_PUBLIC_API_BASE_URL}/landing/stats`,
      );

      const data = response.data.stats;

      setStats([
        [data.master_sheet_entries, "+", "Verified BIN-PCN-GROUP Intelligence"],
        [data.audits_generated, "+", "Audits Generated"],
        [data.active_pharmacies, "+", "Active Pharmacies"],
        ["100", "%", "HIPAA Compliant"],
      ]);
    } catch (err) {
      console.error("Stats error:", err);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  // Scroll-reveal: animate every direct child of each section/header/footer
  // as it enters the viewport, with a small per-child stagger so text and
  // components appear one after another (line by line).
  // useEffect(() => {
  //   if (typeof window === "undefined") return;

  //   const containers = Array.from(
  //     document.querySelectorAll("section, header, footer, main"),
  //   );
  //   const targets: HTMLElement[] = [];

  //   containers.forEach((container) => {
  //     const children = Array.from(container.children) as HTMLElement[];
  //     children.forEach((child, idx) => {
  //       child.classList.add("reveal-on-scroll");
  //       child.style.transitionDelay = `${Math.min(idx * 100, 700)}ms`;
  //       targets.push(child);
  //     });
  //   });

  //   const io = new IntersectionObserver(
  //     (entries) => {
  //       entries.forEach((entry) => {
  //         if (entry.isIntersecting) {
  //           entry.target.classList.add("in-view");
  //           io.unobserve(entry.target);
  //         }
  //       });
  //     },
  //     { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
  //   );

  //   targets.forEach((el) => io.observe(el));

  //   return () => io.disconnect();
  // }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const id = requestAnimationFrame(() => {
      const containers = Array.from(
        document.querySelectorAll("section, header, footer, main"),
      );
      const targets: HTMLElement[] = [];

      containers.forEach((container) => {
        const children = Array.from(container.children) as HTMLElement[];
        children.forEach((child, idx) => {
          const rect = child.getBoundingClientRect();
          if (rect.top < window.innerHeight && rect.bottom > 0) {
            child.classList.add("reveal-on-scroll", "in-view");
            return;
          }
          child.classList.add("reveal-on-scroll");
          child.style.transitionDelay = `${Math.min(idx * 100, 700)}ms`;
          targets.push(child);
        });
      });

      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add("in-view");
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12, rootMargin: "0px 0px -40px 0px" },
      );

      targets.forEach((el) => io.observe(el));
    });

    return () => cancelAnimationFrame(id);
  }, []);

  // Landing page activity for GA4: scroll depth, sections seen, clicks. All of
  // it happens on "/", so page reports alone can't show what visitors did here.
  useEffect(() => {
    // GTM keeps data layer values between pushes, so each event clears the
    // other events' params or GA4 would report stale ones.
    const trackLanding = (data: {
      event: string;
      scroll_percent?: number;
      section_name?: string;
      cta_text?: string;
      cta_url?: string;
    }) =>
      trackEvent({
        scroll_percent: undefined,
        section_name: undefined,
        cta_text: undefined,
        cta_url: undefined,
        ...data,
      });

    const seenDepths = new Set<number>();
    const onScroll = () => {
      const scrollable =
        document.documentElement.scrollHeight - window.innerHeight;
      if (scrollable <= 0) return;
      const percent = (window.scrollY / scrollable) * 100;
      [25, 50, 75].forEach((depth) => {
        if (percent >= depth && !seenDepths.has(depth)) {
          seenDepths.add(depth);
          trackLanding({ event: "landing_scroll", scroll_percent: depth });
        }
      });
    };

    const sectionObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            trackLanding({
              event: "landing_section_view",
              section_name: entry.target.id,
            });
            sectionObserver.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 },
    );
    document
      .querySelectorAll("section[id]")
      .forEach((section) => sectionObserver.observe(section));

    const onClick = (e: MouseEvent) => {
      const el = (e.target as Element).closest?.("a, button");
      if (!el) return;
      const href = el.getAttribute("href");
      trackLanding({
        event: "landing_click",
        cta_text: (el.textContent || "").trim().slice(0, 60),
        // No query string: wa.me / mail links carry prefilled message text
        cta_url: href ? href.split("?")[0] : undefined,
      });
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("click", onClick);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("click", onClick);
      sectionObserver.disconnect();
    };
  }, []);

  const scheduleConsultation = () => {
    window.open(BOOKING_URL, "_blank");
  };

  const handleRequestInfo = () => {
    setIsContactModalOpen(true);
  };

  const downloadScreenConnect = () => {
    window.open("https://auditprorx.screenconnect.com/", "_blank");
  };

  return (
    <div
      className="no-select min-h-screen bg-background text-foreground antialiased"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
    >
      <style>{animationStyles}</style>

      <ContactModal
        isOpen={isContactModalOpen}
        onClose={() => setIsContactModalOpen(false)}
        email={contactEmail}
        phone={contactPhone}
      />

      {/* NAV */}
      <Navbar />
      {/* <header className="sticky top-0 z-50 border-b border-border/60 bg-background/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-9xl items-center justify-between px-4 sm:px-7">
          <Logo />
          <nav className="hidden items-center gap-2 text-sm font-medium text-foreground md:flex lg:gap-3">
            {navLinks.map((l) => (
              <a
                key={l.label}
                href={l.href}
                className="group relative cursor-pointer rounded-md px-3 py-1.5 text-white/70 transition-all duration-200 hover:bg-white/10 hover:text-white hover:shadow-[0_0_0_1px_rgba(255,255,255,0.08)]"
              >
                {l.label}
                <span className="pointer-events-none absolute inset-x-3 -bottom-0.5 h-px origin-left scale-x-0 bg-gradient-to-r from-white/60 to-white/0 transition-transform duration-300 group-hover:scale-x-100" />
              </a>
            ))}
          </nav>
          <div className="hidden items-center gap-4 md:flex lg:gap-8.5">
            <a
              href="https://www.auditprorx.com/auth"
              target="_blank"
              rel="noopener noreferrer"
              className="cursor-pointer text-sm font-medium text-white/90 hover:text-white"
            >
              Log In
            </a>
            <button
              onClick={scheduleConsultation}
              className="cursor-pointer rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-4 py-2 text-sm font-medium text-background shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:from-white animate-fadeInUp stagger-0"
            >
              <span className="cursor-pointer"> Schedule a Consultation</span>
            </button>
          </div>
          <button
            onClick={() => setIsMobileMenuOpen((o) => !o)}
            aria-label="Toggle menu"
            aria-expanded={isMobileMenuOpen}
            className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface text-foreground md:hidden"
          >
            {isMobileMenuOpen ? (
              <X className="h-5 w-5" />
            ) : (
              <Menu className="h-5 w-5" />
            )}
          </button>
        </div>
        {isMobileMenuOpen && (
          <div className="border-t border-border/60 bg-background/95 backdrop-blur md:hidden">
            <nav className="mx-auto flex max-w-9xl flex-col gap-1 px-4 py-4 text-sm font-medium text-white/90">
              {navLinks.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="cursor-pointer rounded-md px-2 py-2 text-white/90 transition hover:bg-surface hover:text-white"
                >
                  {l.label}
                </a>
              ))}
              <div className="mt-2 flex flex-col gap-3 border-t border-border/60 pt-4">
                <a
                  href="https://www.auditprorx.com/auth"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="cursor-pointer px-2 text-sm font-medium text-white/90 hover:text-white"
                >
                  Log In
                </a>
                <button
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    scheduleConsultation();
                  }}
                  className="rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-4 py-2.5 text-sm font-medium text-background shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] hover:from-white"
                >
                  Schedule a Consultation
                </button>
              </div>
            </nav>
          </div>
        )}
      </header> */}

      {/* HERO */}
      <section className="relative overflow-hidden border-b border-border/60">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.06),transparent_60%)]" />
        <div className="relative mx-auto max-w-[1440px] px-4 pt-10 pb-12 text-center sm:px-7 sm:pt-20 sm:pb-16">
          <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
            <div
              className="absolute top-[20%] left-0 w-[1600px] h-[1600px] rounded-full blur-[220px]"
              style={{
                background:
                  "radial-gradient(circle, hsl(210 15% 50% / 0.05), transparent 70%)",
              }}
            />

            <div
              className="absolute bottom-[-300px] right-0 w-[1000px] h-[1000px] rounded-full blur-[200px]"
              style={{
                background:
                  "radial-gradient(circle, hsl(0 0% 30% / 0.1), transparent 70%)",
              }}
            />

            <div
              className="absolute top-[75%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1500px] h-[1500px] rounded-full border"
              style={{ borderColor: "hsl(0 0% 15%)" }}
            />

            <div
              className="absolute top-[75%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[1100px] h-[1100px] rounded-full border"
              style={{ borderColor: "hsl(0 0% 10%)" }}
            />

            <div
              className="absolute inset-0 opacity-[0.03]"
              style={{
                backgroundImage:
                  "linear-gradient(hsl(0 0% 50%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 50%) 1px, transparent 1px)",
                backgroundSize: "200px 200px",
              }}
            />
          </div>
          <Pill>Enterprise Pharmacy Operations Platform</Pill>
          <h1 className="mx-auto mt-6 max-w-5xl text-[28px] font-semibold leading-[1.15] tracking-tight sm:mt-8 sm:text-5xl md:text-7xl md:leading-[1.05] animate-fadeInUp stagger-1">
            Pharmacy Audit Software For
            <br className="hidden xs:block sm:block" />
            <span className="block text-muted-foreground/70 animate-fadeInUp stagger-2 sm:inline">
              Independent Pharmacies
            </span>
          </h1>
          <p className="mx-auto mt-5 max-w-3xl px-1 text-[14px] leading-relaxed text-white/60 sm:mt-7 sm:text-[15px] animate-fadeInUp stagger-3">
            Pharmacy audit software independent pharmacies use to automate PBM
            audit defense, wholesaler reconciliation, and NDC inventory audits
            HIPAA-compliant, built by pharmacists.
          </p>
          <div className="relative z-20 mt-7 flex w-full flex-col items-stretch justify-center gap-3 sm:mt-9 sm:w-auto sm:flex-row sm:items-center animate-fadeInUp stagger-4">
            <Link
              href="/auth?mode=signup"
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-5 py-3 text-sm font-medium text-background shadow-[inset_0_1px_0_rgba(255,255,255,0.4)] transition hover:from-white sm:w-auto"
            >
              Start 14-day free trial <ArrowRight className="h-4 w-4" />
            </Link>
            <a
              href={BOOKING_URL}
              onClick={(e) => {
                e.preventDefault();
                const w = window.open(BOOKING_URL, "_blank");
                if (w) w.opener = null;
              }}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-border bg-surface px-5 py-3 text-sm text-foreground transition hover:bg-surface-2 sm:w-auto"
            >
              Schedule a Consultation
            </a>
          </div>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-4 text-sm text-muted-foreground animate-fadeInUp stagger-5">
            <div className="flex -space-x-2">
              {[
                { initial: "RA", gradients: "from-blue-400 to-cyan-300" },
                { initial: "IA", gradients: "from-cyan-300 to-cyan-500" },
                { initial: "KA", gradients: "from-pink-300 to-rose-400" },
              ].map((item, i) => (
                <div
                  key={item.initial}
                  className={`h-7 w-7 rounded-full border-2 border-background bg-gradient-to-br ${item.gradients} flex items-center justify-center text-xs font-bold text-white`}
                >
                  {item.initial}
                </div>
              ))}
            </div>
            <div className="flex gap-0.5 text-foreground">
              {[...Array(5)].map((_, i) => (
                <Star key={i} className="h-3.5 w-3.5 fill-foreground" />
              ))}
            </div>
            <span>Trusted by {stats[2][0]}+ active pharmacies</span>
          </div>

          <div className="mx-auto mt-16 max-w-5xl rounded-2xl border border-border bg-surface shadow-2xl animate-scaleIn stagger-6">
            <div className="flex items-center gap-2 border-b border-border bg-surface-2 px-4 py-3">
              <div className="flex gap-1.5">
                <span className="h-3 w-3 rounded-full bg-zinc-700" />
                <span className="h-3 w-3 rounded-full bg-zinc-700" />
                <span className="h-3 w-3 rounded-full bg-zinc-700" />
              </div>
              <div className="mx-auto rounded-md bg-background px-4 py-1 text-xs text-muted-foreground">
                auditprorx.com/client-workspace
              </div>
            </div>
            <div className="grid grid-cols-1 gap-0 md:grid-cols-[220px_1fr]">
              <aside className="border-b border-border p-3 text-left text-sm md:border-b-0 md:border-r">
                {(
                  [
                    ["inventory-reports", "Inventory Reports"],
                    ["drug-lookup", "Drug Lookup"],
                    ["inventory-view", "Inventory View"],
                    ["leads", "Leads"],
                  ] as const
                ).map(([key, label]) => {
                  const active = activeDashTab === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setActiveDashTab(key)}
                      className={`mb-1 flex w-full items-center gap-2 rounded-md px-3 py-2 text-left transition cursor-pointer ${
                        active
                          ? "bg-surface-2 text-foreground"
                          : "text-muted-foreground hover:bg-surface-2/60 hover:text-foreground"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          active ? "bg-success" : "bg-muted-foreground/50"
                        }`}
                      />
                      {label}
                    </button>
                  );
                })}
              </aside>
              <div className="p-4 text-left sm:p-6">
                {activeDashTab === "inventory-reports" && (
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-semibold">Inventory Reports</h3>
                        <p className="text-xs text-muted-foreground">
                          Q4 2024 · 240 reports generated
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          className="cursor-pointer rounded-md border border-border bg-surface px-3 py-1.5 text-xs text-muted-foreground"
                        >
                          Export
                        </button>
                        <button
                          type="button"
                          className="cursor-pointer rounded-md bg-gradient-to-b from-zinc-200 to-zinc-400 px-3 py-1.5 text-xs font-medium text-background"
                        >
                          + New Report
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {[
                        ["Revenue Saved", "$847K", "+12%", "success"],
                        ["Audits Resolved", "94.2%", "+3.1%", "success"],
                        ["Active Claims", "47", "", ""],
                        ["Avg Response", "2.4 days", "", ""],
                      ].map(([l, v, d, c]) => (
                        <div
                          key={l}
                          className="rounded-lg border border-border bg-surface-2 p-3"
                        >
                          <div className="text-[11px] text-muted-foreground">
                            {l}
                          </div>
                          <div className="mt-1 text-lg font-semibold">{v}</div>
                          {d && (
                            <div
                              className={`text-[11px] ${c === "success" ? "text-success" : "text-muted-foreground"}`}
                            >
                              {d}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                      <table className="w-full min-w-[560px] text-xs">
                        <thead className="bg-surface-2 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                          <tr>
                            {[
                              "NDC",
                              "Drug Name",
                              "Ordered",
                              "Billed",
                              "Shortage",
                              "Status",
                            ].map((h) => (
                              <th key={h} className="px-4 py-2.5 whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {[
                            [
                              "00093-0150",
                              "Amoxicillin 500mg",
                              "1,240",
                              "1,180",
                              "60",
                              "Active",
                              "success",
                            ],
                            [
                              "00071-0155",
                              "Lisinopril 10mg",
                              "850",
                              "792",
                              "58",
                              "Review",
                              "warning",
                            ],
                            [
                              "00093-1040",
                              "Metformin 500mg",
                              "2,100",
                              "2,040",
                              "60",
                              "OK",
                              "",
                            ],
                            [
                              "00071-0215",
                              "Atorvastatin 20mg",
                              "640",
                              "580",
                              "60",
                              "Urgent",
                              "danger",
                            ],
                            [
                              "00093-0032",
                              "Omeprazole 20mg",
                              "1,120",
                              "1,050",
                              "70",
                              "OK",
                              "",
                            ],
                          ].map((r) => (
                            <tr key={r[0]} className="text-muted-foreground">
                              <td className="px-4 py-3 font-mono">{r[0]}</td>
                              <td className="px-4 py-3 text-foreground">
                                {r[1]}
                              </td>
                              <td className="px-4 py-3">{r[2]}</td>
                              <td className="px-4 py-3 text-foreground">
                                {r[3]}
                              </td>
                              <td className="px-4 py-3">{r[4]}</td>
                              <td className="px-4 py-3">
                                <span
                                  className={`rounded-full px-2 py-0.5 text-[10px] ${
                                    r[6] === "success"
                                      ? "bg-success/15 text-success"
                                      : r[6] === "warning"
                                        ? "bg-warning/15 text-warning"
                                        : r[6] === "danger"
                                          ? "bg-danger/15 text-danger"
                                          : "bg-muted text-muted-foreground"
                                  }`}
                                >
                                  {r[5]}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeDashTab === "drug-lookup" && (
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-semibold">Drug Intelligence Hub</h3>
                        <p className="text-xs text-muted-foreground">
                          Search by NDC, BIN, PCN, GROUP, or drug name
                        </p>
                      </div>
                      <button
                        type="button"
                        className="cursor-pointer rounded-md bg-gradient-to-b from-zinc-200 to-zinc-400 px-3 py-1.5 text-xs font-medium text-background"
                      >
                        New Search
                      </button>
                    </div>
                    <div className="mt-4 flex items-center gap-2 rounded-lg border border-border bg-surface-2 px-3 py-2">
                      <Search className="h-4 w-4 text-muted-foreground" />
                      <input
                        type="text"
                        readOnly
                        defaultValue="Mounjaro 5mg/0.5ml"
                        className="flex-1 bg-transparent text-sm text-foreground outline-none"
                      />
                      <span className="rounded-full bg-surface px-2 py-0.5 text-[10px] text-muted-foreground">
                        NDC 00002-1495-80
                      </span>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
                      {[
                        ["Total Rx Volume", "12,480"],
                        ["Insurance Paid", "$2.4M"],
                        ["Avg Reimb / Unit", "$184.20"],
                        ["Verified Variants", "7"],
                      ].map(([l, v]) => (
                        <div
                          key={l}
                          className="rounded-lg border border-border bg-surface-2 p-3"
                        >
                          <div className="text-[11px] text-muted-foreground">
                            {l}
                          </div>
                          <div className="mt-1 text-lg font-semibold">{v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                      <table className="w-full min-w-[560px] text-xs">
                        <thead className="bg-surface-2 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                          <tr>
                            {["BIN", "PCN", "GROUP", "Payer", "Avg Paid"].map(
                              (h) => (
                                <th key={h} className="px-4 py-2.5">
                                  {h}
                                </th>
                              ),
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {[
                            [
                              "610502",
                              "MEDDPRIME",
                              "RX4444",
                              "OptumRx",
                              "$192.10",
                            ],
                            [
                              "003858",
                              "A4",
                              "RXEFGH",
                              "Express Scripts",
                              "$178.40",
                            ],
                            [
                              "015905",
                              "CRX",
                              "RX2025",
                              "CVS Caremark",
                              "$184.20",
                            ],
                            [
                              "020107",
                              "MEDDADV",
                              "MAPDRX",
                              "Humana",
                              "$201.55",
                            ],
                          ].map((r) => (
                            <tr key={r[0]} className="text-muted-foreground">
                              <td className="px-4 py-3 font-mono text-foreground">
                                {r[0]}
                              </td>
                              <td className="px-4 py-3 font-mono">{r[1]}</td>
                              <td className="px-4 py-3 font-mono">{r[2]}</td>
                              <td className="px-4 py-3 text-foreground">
                                {r[3]}
                              </td>
                              <td className="px-4 py-3 text-foreground font-semibold">
                                {r[4]}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {activeDashTab === "inventory-view" && (
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-semibold">
                          Inventory Exchange Network
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          Verified surplus listings · Live
                        </p>
                      </div>
                      <button
                        type="button"
                        className="cursor-pointer rounded-md bg-gradient-to-b from-zinc-200 to-zinc-400 px-3 py-1.5 text-xs font-medium text-background"
                      >
                        + New Listing
                      </button>
                    </div>
                    <div className="mt-3 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[11px] text-warning">
                      <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      <span>
                        Patient-specific Rx transfers only under DSCSA.
                        Controlled substances are never listed.
                      </span>
                    </div>
                    <div className="mt-4 space-y-3">
                      {[
                        [
                          "Mounjaro 5mg/0.5ml inj",
                          "00002-1495-80",
                          "21",
                          "Jul 2026",
                          "$25.00",
                          "United Drugs Rx LLC",
                        ],
                        [
                          "Ozempic 1mg pen",
                          "00169-4132-12",
                          "8",
                          "Mar 2026",
                          "$340.00",
                          "Riverside Pharmacy",
                        ],
                        [
                          "Trulicity 1.5mg pen",
                          "00002-1434-80",
                          "14",
                          "Sep 2026",
                          "$210.00",
                          "Central Care Rx",
                        ],
                      ].map((r) => (
                        <div
                          key={r[1]}
                          className="rounded-xl border border-border bg-surface-2/40 p-3"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <div className="text-sm font-semibold truncate">
                                {r[0]}
                              </div>
                              <div className="font-mono text-[11px] text-muted-foreground">
                                NDC {r[1]}
                              </div>
                            </div>
                            <button
                              type="button"
                              className="cursor-pointer shrink-0 inline-flex items-center gap-1 rounded-md bg-foreground px-2.5 py-1.5 text-[11px] font-medium text-background"
                            >
                              Connect <ArrowRight className="h-3 w-3" />
                            </button>
                          </div>
                          <div className="mt-3 grid grid-cols-4 gap-3 text-xs">
                            <div>
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                Available
                              </div>
                              <div className="mt-0.5 font-semibold">{r[2]}</div>
                            </div>
                            <div>
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                Expiry
                              </div>
                              <div className="mt-0.5 font-semibold">{r[3]}</div>
                            </div>
                            <div>
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                Shelf Cost
                              </div>
                              <div className="mt-0.5 font-semibold">{r[4]}</div>
                            </div>
                            <div className="truncate">
                              <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                                Holder
                              </div>
                              <div className="mt-0.5 font-semibold truncate inline-flex items-center gap-1">
                                {r[5]}
                                <ShieldCheck className="h-3 w-3 text-success shrink-0" />
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {activeDashTab === "leads" && (
                  <div>
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h3 className="font-semibold">Reimbursement Leads</h3>
                        <p className="text-xs text-muted-foreground">
                          Curated opportunities · Updated daily
                        </p>
                      </div>
                      <div className="flex rounded-md border border-border p-0.5 text-xs">
                        <button
                          type="button"
                          className="cursor-pointer rounded bg-surface-2 px-3 py-1"
                        >
                          All Regions
                        </button>
                        <button
                          type="button"
                          className="cursor-pointer px-3 py-1 text-muted-foreground"
                        >
                          NJ
                        </button>
                        <button
                          type="button"
                          className="cursor-pointer px-3 py-1 text-muted-foreground"
                        >
                          NY
                        </button>
                      </div>
                    </div>
                    <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
                      {[
                        ["High-Value Opps", "32"],
                        ["Avg AWP", "$412"],
                        ["Avg WAC", "$338"],
                      ].map(([l, v]) => (
                        <div
                          key={l}
                          className="rounded-lg border border-border bg-surface-2 p-3"
                        >
                          <div className="text-[11px] text-muted-foreground">
                            {l}
                          </div>
                          <div className="mt-1 text-lg font-semibold">{v}</div>
                        </div>
                      ))}
                    </div>
                    <div className="mt-4 overflow-x-auto rounded-lg border border-border">
                      <table className="w-full min-w-[560px] text-xs">
                        <thead className="bg-surface-2 text-left text-[10px] uppercase tracking-wider text-muted-foreground">
                          <tr>
                            {[
                              "Drug",
                              "NDC",
                              "Region",
                              "Payer",
                              "AWP",
                              "Action",
                            ].map((h) => (
                              <th key={h} className="px-4 py-2.5">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-border">
                          {[
                            [
                              "Eliquis 5mg",
                              "00003-0894",
                              "NJ",
                              "Horizon BCBS",
                              "$580",
                            ],
                            [
                              "Jardiance 25mg",
                              "00597-0153",
                              "NY",
                              "EmblemHealth",
                              "$640",
                            ],
                            [
                              "Xarelto 20mg",
                              "50458-0578",
                              "NJ",
                              "Aetna",
                              "$612",
                            ],
                            [
                              "Farxiga 10mg",
                              "00310-6125",
                              "NY",
                              "United",
                              "$598",
                            ],
                          ].map((r) => (
                            <tr key={r[0]} className="text-muted-foreground">
                              <td className="px-4 py-3 text-foreground">
                                {r[0]}
                              </td>
                              <td className="px-4 py-3 font-mono">{r[1]}</td>
                              <td className="px-4 py-3">{r[2]}</td>
                              <td className="px-4 py-3 text-foreground">
                                {r[3]}
                              </td>
                              <td className="px-4 py-3 text-foreground font-semibold">
                                {r[4]}
                              </td>
                              <td className="px-4 py-3">
                                <button
                                  type="button"
                                  className="cursor-pointer rounded-md border border-border px-2 py-1 text-[10px] text-foreground hover:bg-surface-2"
                                >
                                  View
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* STATS */}
      {/* <div
        className="absolute inset-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(hsl(0 0% 50%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 50%) 1px, transparent 1px)",
          backgroundSize: "60px 60px",
        }}
      /> */}
      <section className="border-b border-border/60">
        <div className="mx-auto grid max-w-[1440px] grid-cols-2 divide-x divide-border md:grid-cols-4">
          {stats.map(([v, s, l], idx) => (
            <div
              key={l}
              className="px-7 py-12 text-center animate-fadeInUp"
              style={{ animationDelay: `${idx * 0.15}s` }}
            >
              <div className="text-4xl font-semibold">
                <Counter target={parseInt(v)} suffix={s} />
              </div>
              <div className="mt-2 text-sm text-muted-foreground">{l}</div>
            </div>
          ))}
        </div>
        {/* <div
          className="absolute inset-0 opacity-[0.03]"
          style={{
            backgroundImage:
              "linear-gradient(hsl(0 0% 50%) 1px, transparent 1px), linear-gradient(90deg, hsl(0 0% 50%) 1px, transparent 1px)",
            backgroundSize: "60px 60px",
          }}
        /> */}
      </section>

      {/* MARQUEE TAGS */}
      <section className="border-b border-border/60 py-10">
        <p className="text-center font-semibold text-xs tracking-[0.3em] text-muted-foreground/70 animate-fadeInUp stagger-0">
          BUILT FOR MODERN PHARMACY WORKFLOWS
        </p>
        <div className="mt-6 overflow-hidden">
          <div className="marquee-wrapper">
            <div className="marquee-content animate">
              {[
                "Audit Defense",
                "Drug Lookup",
                "Audit Reports",
                "Claims Recovery",
                "Compliance Reporting",
                "Pharmacy Networks",
                "Revenue Protection",
                "HIPAA Security",
              ].map((t, idx) => (
                <span
                  key={`${t}-1`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-surface px-4 py-1.5 text-xs text-white/60 animate-fadeInUp"
                  style={{ animationDelay: `${idx * 0.05}s` }}
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
                  {t}
                </span>
              ))}
              {[
                "Audit Defense",
                "Drug Lookup",
                "Audit Reports",
                "Claims Recovery",
                "Compliance Reporting",
                "Pharmacy Networks",
                "Revenue Protection",
                "HIPAA Security",
              ].map((t) => (
                <span
                  key={`${t}-2`}
                  className="inline-flex items-center gap-2 rounded-full border border-white/60 bg-surface px-4 py-1.5 text-xs text-white/60"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-white/60" />
                  {t}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* FEATURES GRID */}
      <section
        id="features"
        className="border-b border-border/60 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-7">
          <div className="text-center">
            <Pill>Platform Capabilities</Pill>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
              Everything Your Pharmacy Team Needs
            </h2>
            <p className="mx-auto mt-4 max-w-xl text-muted-foreground animate-fadeInUp stagger-2">
              Built by pharmacists, for pharmacists. Every capability engineered
              to protect revenue and simplify operations.
            </p>
          </div>
          {/* <div className="mt-14 grid gap-5 md:grid-cols-3">
            {[
              [
                FileText,
                "Inventory Audit Reports",
                "Generate detailed pharmacy audit reports across multiple wholesalers. Track every NDC, drug, and unit billed vs. ordered — pre-built templates and one-click exports ready for any PBM audit.",
              ],
              [
                SearchCode,
                "Digital Drug Lookup",
                "Search any drug by brand name, generic name, or NDC against a 60K+ database. Instantly access pricing, GPI group, and reference data sourced directly from the industry's most trusted catalogs.",
              ],
              [
                AlertTriangle,
                "Aberrant Risk Detection",
                "Surface high-risk billing patterns before PBMs do. Automated flagging on quantity outliers, refill anomalies, and NDC-level discrepancies — so you can fix exposure before it becomes a chargeback.",
              ],
              [
                Network,
                "Pharmacy Inventory Network",
                "Connect with fellow pharmacies to source short-dated or excess inventory in a private, trusted marketplace. Post once, move stock, and recover capital that would otherwise sit on your shelves.",
              ],
              [
                Settings2,
                "Admin Automation",
                "Streamline day-to-day pharmacy admin — credentialing reminders, document organization, and operational workflows handled in the background so your team stays focused on patient care.",
              ],
              [
                LifeBuoy,
                "Product Support Hub",
                "Direct access to pharmacy-savvy support, onboarding guides, and a growing knowledge base. Real humans who understand independent pharmacy operations — not generic ticket queues.",
              ],
            ].map(([Icon, t, d]: any, idx) => (
              <div
                key={t}
                className="rounded-2xl border border-border bg-surface p-6 animate-fadeInUp transition-all hover:shadow-lg hover:border-border/80 flex flex-col"
                style={{ animationDelay: `${0.1 + idx * 0.1}s` }}
              >
                <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface-2 animate-fadeInUp">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <h3
                  className="mt-4 font-semibold animate-fadeInUp"
                  style={{ animationDelay: `${0.15 + idx * 0.1}s` }}
                >
                  {t}
                </h3>
                <p
                  className="mt-2 text-sm leading-relaxed text-muted-foreground flex-grow animate-fadeInUp"
                  style={{ animationDelay: `${0.2 + idx * 0.1}s` }}
                >
                  {d}
                </p>
              </div>
            ))}
          </div> */}
          <div className="mt-16 divide-y divide-border/70 border-y border-border/70">
            <div className="grid grid-cols-1 md:grid-cols-2">
              {[
                [
                  FileText,
                  "Inventory Audit Reports",
                  "Generate pharmacy audit reports with wholesaler, NDC, and billing reconciliation in minutes.",
                ],

                [
                  SearchCode,
                  "Digital Drug Lookup",
                  "Search 60K+ drugs by NDC, brand, or generic name with real-time PBM reference data.",
                ],

                [
                  Users,
                  "Pharmacy Leads",
                  "Access admin-curated reimbursement opportunities, profitable drug leads, and payer insights.",
                ],

                [
                  Network,
                  "Pharmacy Inventory Network",
                  "Connect with pharmacies to buy, sell, and manage short-dated or excess inventory efficiently.",
                ],

                [
                  Settings2,
                  "Admin Automation",
                  "Simplify pharmacy operations with automated workflows, reminders, and document management.",
                ],

                [
                  LifeBuoy,
                  "Product Support Hub",
                  "Get direct access to onboarding help, support resources, and pharmacy-focused assistance.",
                ],
              ].map(([Icon, t, d]: any, idx) => (
                <div
                  key={t}
                  className="group border-b border-border/70 p-6 animate-fadeInUp transition-colors hover:bg-surface/40"
                  style={{ animationDelay: `${0.1 + idx * 0.08}s` }}
                >
                  <div className="grid grid-cols-12 gap-6">
                    {/* Index number */}
                    {/* <div className="col-span-12 md:col-span-1">
                      <span className="font-mono text-sm tracking-widest text-muted-foreground">
                        {String(idx + 1).padStart(2, "0")}
                      </span>
                    </div> */}

                    {/* Icon */}
                    <div className="col-span-12 md:col-span-2">
                      <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface-2 transition-transform group-hover:-translate-y-0.5">
                        <Icon className="h-5 w-5 text-muted-foreground" />
                      </div>
                    </div>

                    {/* Content */}
                    <div className="col-span-12 md:col-span-9">
                      <h3 className="text-xl font-semibold tracking-tight">
                        {t}
                      </h3>

                      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                        {d}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* INVENTORY REPORTS */}
      <section
        id="audit-reports"
        className="border-b border-border/60 py-16 sm:py-24"
      >
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-7 lg:grid-cols-2">
          <div className="animate-slideInLeft">
            <Pill>Inventory Reports</Pill>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl animate-fadeInUp stagger-1">
              Audit Reporting Suite
            </h2>
            <p className="mt-4 text-muted-foreground animate-fadeInUp stagger-2">
              Generate detailed inventory audit reports that track medication
              inventory, identify discrepancies, and provide actionable
              insights. Our intelligent reporting system delivers comprehensive
              analysis across all pharmacy locations.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Real-time inventory tracking and shortage alerts",
                "Detailed NDC and medication analysis",
                "Automated report generation and export",
                "Multi-location inventory consolidation",
              ].map((f, idx) => (
                <li
                  key={f}
                  className="flex items-center gap-3 animate-fadeInUp"
                  style={{ animationDelay: `${0.3 + idx * 0.1}s` }}
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-surface-2">
                    <Check className="h-3 w-3 text-success" />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-6 animate-slideInRight overflow-x-auto">
            <div className="flex items-start justify-between animate-fadeInUp">
              <div>
                <h4 className="font-semibold">Inventory Reports</h4>
                <p className="text-xs text-muted-foreground">
                  Updated 3 minutes ago
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                Live
              </span>
            </div>
            <div className="mt-5 grid grid-cols-[1fr_1fr_0.8fr_0.8fr_0.8fr_1fr_1fr] gap-3 text-[9px] uppercase tracking-wider text-muted-foreground animate-fadeInUp stagger-1 whitespace-nowrap">
              <div>NDC</div>
              <div>Drug Name</div>
              <div>Total Ordered</div>
              <div>Total Billed</div>
              <div>Total Shortage</div>
              <div>Highest Cost</div>
              <div>PBM/Payer</div>
            </div>
            <div className="mt-2 divide-y divide-border">
              {[
                ["00093-0150","Amoxicillin 500mg","1,240","1,180","60","$2,840.00","Medicaid/Commercial","success"],
                ["00071-0155","Lisinopril 10mg","850","792","58","$1,950.00","Medicare/Medicaid","warning"],
                ["00093-1040","Metformin 500mg","2,100","2,040","60","$3,240.00","Commercial","success"],
                ["00071-0215","Atorvastatin 20mg","640","580","60","$2,320.00","Medicare/Commercial","danger"],
                ["00093-0032","Omeprazole 20mg","1,120","1,050","70","$1,680.00","Medicaid","success"],
              ].map((r, idx) => (
                <div
                  key={r[0]}
                  className="grid grid-cols-[1fr_1fr_0.8fr_0.8fr_0.8fr_1fr_1fr] gap-3 items-center py-3 text-xs animate-fadeInUp whitespace-nowrap"
                  style={{ animationDelay: `${0.2 + idx * 0.1}s` }}
                >
                  <div className="font-mono text-foreground">{r[0]}</div>
                  <div className="text-foreground">{r[1]}</div>
                  <div className="text-muted-foreground">{r[2]}</div>
                  <div className="text-muted-foreground">{r[3]}</div>
                  <div className="text-muted-foreground">{r[4]}</div>
                  <div className="text-foreground font-semibold">{r[5]}</div>
                  <div>
                    <span className={`rounded-full px-2 py-0.5 text-[9px] inline-block ${r[7] === "success" ? "bg-success/15 text-success" : r[7] === "warning" ? "bg-warning/15 text-warning" : "bg-danger/15 text-danger"}`}>
                      {r[6]}
                    </span>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs animate-fadeInUp stagger-9">
              <span className="text-muted-foreground">
                Showing 5 of 240 inventory reports
              </span>
              <Link
                href="/auth?mode=signup"
                className="rounded-md border border-border px-3 py-1.5 hover:bg-surface-2 transition-colors"
              >
                View All Reports
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ANALYTICS */}
      <section className="border-b border-border/60 py-16 sm:py-24">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-7 lg:grid-cols-2">
          {/* <div className="rounded-2xl border border-border bg-surface p-6 animate-slideInLeft">
            <div className="animate-fadeInUp stagger-0">
              <h4 className="font-semibold">Audit Savings — Last 6 Months</h4>
              <p className="text-xs text-muted-foreground">
                Revenue protected through successful audit defense
              </p>
            </div>
            <div className="mt-6 flex h-40 items-end gap-4">
              {[
                ["Jul", 30],
                ["Aug", 50],
                ["Sep", 65],
                ["Oct", 80],
                ["Nov", 90],
                ["Dec", 100],
              ].map(([m, h]: any, idx) => (
                <div
                  key={m}
                  className="flex flex-1 flex-col items-center gap-2 animate-fadeInUp"
                  style={{ animationDelay: `${0.1 + idx * 0.1}s` }}
                >
                  <div
                    className="w-full rounded-md bg-gradient-to-t from-zinc-700 to-zinc-400 transition-all hover:opacity-80"
                    style={{ height: `${h}%` }}
                  />
                  <span className="text-[10px] text-muted-foreground">{m}</span>
                </div>
              ))}
            </div>
            <div className="mt-6 grid grid-cols-2 gap-4">
              <div className="rounded-lg border border-border bg-surface-2 p-4 animate-fadeInUp stagger-7">
                <div className="text-xs text-muted-foreground">
                  Total Revenue Saved
                </div>
                <div className="mt-1 text-2xl font-semibold">$847K</div>
                <div className="mt-1 text-[11px] text-success">
                  ▲ +12.4%{" "}
                  <span className="text-muted-foreground">vs last period</span>
                </div>
              </div>
              <div className="rounded-lg border border-border bg-surface-2 p-4 animate-fadeInUp stagger-8">
                <div className="text-xs text-muted-foreground">
                  Audit Success Rate
                </div>
                <div className="mt-1 text-2xl font-semibold">94.2%</div>
                <div className="mt-1 text-[11px] text-success">
                  ▲ +3.1%{" "}
                  <span className="text-muted-foreground">improvement</span>
                </div>
              </div>
            </div>
          </div> */}
          {/* LEFT — copy + feature list */}
          <div id="overview" className="animate-slideInLeft">
            <Pill>Demonstration Walkthrough</Pill>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
              See <span className="text-shimmer">AuditProRx</span> in motion
            </h2>
            <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted-foreground animate-fadeInUp stagger-2">
              Watch how pharmacies turn a stack of wholesaler invoices and
              inventory exports into a defensible, PBM-ready audit report — in
              minutes, not days.
            </p>
            <ul className="mt-8 space-y-4">
              {[
                [
                  Clock,
                  "Minutes, not weeks",
                  "Upload, map, and generate a complete audit response in a single sitting.",
                ],
                [
                  ShieldCheck,
                  "Defensible by design",
                  "Every NDC is matched to BIN/PCN/Group PBM data automatically.",
                ],
                [
                  BarChart3,
                  "Numbers that hold up",
                  "Per-NDC financials roll into board-ready compliance reports.",
                ],
              ].map(([Icon, title, desc]: any, idx) => (
                <li
                  key={title}
                  className="flex items-start gap-4 animate-fadeInUp"
                  style={{ animationDelay: `${0.25 + idx * 0.12}s` }}
                >
                  <span className="mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-surface-2">
                    <Icon className="h-5 w-5 text-zinc-200" />
                  </span>
                  <div>
                    <div className="font-medium">{title}</div>
                    <div className="mt-1 text-sm leading-relaxed text-muted-foreground">
                      {desc}
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <div className="mt-9 flex items-center gap-4 animate-fadeInUp stagger-7">
              <div>
                <div className="text-2xl font-semibold">~2 min</div>
                <div className="text-xs text-muted-foreground">
                  avg. report time
                </div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <div className="text-2xl font-semibold">24K+</div>
                <div className="text-xs text-muted-foreground">
                  NDCs benchmarked
                </div>
              </div>
              <div className="h-8 w-px bg-border" />
              <div>
                <div className="text-2xl font-semibold">94.2%</div>
                <div className="text-xs text-muted-foreground">
                  audit success
                </div>
              </div>
            </div>
          </div>

          {/* RIGHT — portrait demo video */}
          <div className="animate-slideInRight">
            {/* <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl animate-fadeInUp stagger-1">
              Data-Driven Audit Intelligence
            </h2>
            <p className="mt-4 text-muted-foreground animate-fadeInUp stagger-2">
              Visualize audit performance with powerful analytics. Understand
              trends, identify vulnerabilities, and make informed decisions to
              protect your pharmacy's bottom line.
            </p> */}
            <div className="relative mx-auto w-full max-w-[320px] animate-scaleIn stagger-3">
              {/* decorative glow behind the device */}
              <div className="pointer-events-none absolute -inset-8 -z-10 rounded-full bg-gradient-to-tr from-zinc-600/25 via-zinc-400/10 to-transparent blur-3xl animate-blobPulse" />

              {/* floating device frame */}
              <div className="animate-floatY">
                <div className="relative rounded-[2rem] border border-border bg-surface-2 p-2 shadow-2xl">
                  <div className="relative overflow-hidden rounded-[1.5rem] bg-black">
                    <video
                      src="/v1.mp4"
                      className="block h-auto w-full"
                      autoPlay
                      muted
                      loop
                      playsInline
                      controls
                      preload="metadata"
                    />

                    {/* live badge */}
                    <div className="pointer-events-none absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-black/55 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wider text-white backdrop-blur-sm">
                      <span className="relative flex h-2 w-2">
                        <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-red-500 opacity-75" />
                        <span className="relative inline-flex h-2 w-2 rounded-full bg-red-500" />
                      </span>
                      Live demo
                    </div>
                  </div>
                </div>
              </div>
            </div>
            {/* <ul className="mt-6 space-y-3 text-sm">
              {[
                "Real-time revenue protection dashboards",
                "Audit trend analysis and forecasting",
                "Risk scoring and vulnerability detection",
                "Exportable compliance and board reports",
              ].map((f, idx) => (
                <li
                  key={f}
                  className="flex items-center gap-3 animate-fadeInUp"
                  style={{ animationDelay: `${0.4 + idx * 0.1}s` }}
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-surface-2">
                    <Check className="h-3 w-3 text-success" />
                  </span>
                  {f}
                </li>
              ))}
            </ul> */}
          </div>
        </div>
      </section>

      {/* DRUG LOOKUP */}
      <section
        id="drug-lookup"
        className="border-b border-border/60 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-7">
          <div className="text-center">
            <Pill>Drug Intelligence</Pill>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
              Drug Intelligence Hub
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground animate-fadeInUp stagger-2">
              Search any drug by name, NDC, BIN, PCN, or GROUP and instantly
              surface community-sourced benchmarks — variants, total Rx volume,
              insurance paid, and average reimbursement per unit.
            </p>
          </div>
          <div className="mt-14 grid gap-6 lg:grid-cols-[1fr_1.5fr]">
            <div className="space-y-3">
              {[
                [
                  Search,
                  "NDC-Based Search",
                  "Instant lookup by NDC code, drug name, or manufacturer across 500K+ medications.",
                ],
                [
                  DollarSign,
                  "Real-Time Drug Pricing",
                  "Access current MAC pricing, AWP data, and cost benchmarks for informed purchasing decisions.",
                ],
                [
                  FileSpreadsheet,
                  "Formulary Intelligence",
                  "Understand payer tier placement, prior auth requirements, and formulary positioning.",
                ],
                [
                  ArrowRight,
                  "Workflow Integration",
                  "Drug data surfaces automatically within audit responses — zero manual lookup required.",
                ],
              ].map(([Icon, t, d]: any, idx) => (
                <div
                  key={t}
                  className="rounded-2xl border border-border bg-surface p-5 animate-fadeInUp transition-all hover:shadow-lg hover:border-border/80"
                  style={{ animationDelay: `${0.1 + idx * 0.1}s` }}
                >
                  <div className="flex items-start gap-4">
                    <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border bg-surface-2">
                      <Icon className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <h4 className="font-semibold">{t}</h4>
                      <p className="mt-1 text-sm text-muted-foreground">{d}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6 animate-slideInRight">
              <div className="flex items-center justify-between animate-fadeInUp stagger-0">
                <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  <Search className="h-4 w-4" /> Drug Search &amp; Filters
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs text-success">
                  <span className="h-1.5 w-1.5 rounded-full bg-success" />
                  Community data
                </span>
              </div>

              {/* Filter row: Drug Name / BIN / PCN / GROUP */}
              <div className="mt-5 grid grid-cols-2 gap-2 animate-fadeInUp stagger-1 lg:grid-cols-4">
                {[
                  ["Drug Name", "MOUNJARO"],
                  ["BIN", "e.g. 004336"],
                  ["PCN", "e.g. MCAIDADV"],
                  ["GROUP", "e.g. RX8826"],
                ].map(([label, val], idx) => (
                  <div key={label}>
                    <div className="mb-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                      {label}
                    </div>
                    <div
                      className={`truncate rounded-lg border border-border bg-background px-3 py-2 text-xs ${idx === 0 ? "font-semibold text-foreground" : "text-muted-foreground"}`}
                    >
                      {val}
                    </div>
                  </div>
                ))}
              </div>

              {/* Result heading */}
              <div className="mt-6 animate-fadeInUp stagger-2">
                <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                  Drug Lookup
                </div>
                <div className="mt-1 text-2xl font-semibold tracking-tight">
                  MOUNJARO
                </div>
                <p className="text-xs text-muted-foreground">
                  Found 15 variants across the AuditProRx community
                </p>
              </div>

              {/* Summary stat chips */}
              <div className="mt-4 grid grid-cols-2 gap-2 animate-fadeInUp stagger-3 lg:grid-cols-4">
                {[
                  ["Variants", "15"],
                  ["Total Rx", "303"],
                  ["Total Ins Paid", "$311,157"],
                  ["Avg / Unit", "$469.32"],
                ].map(([label, val]) => (
                  <div
                    key={label}
                    className="rounded-lg border border-border bg-surface-2/50 p-3"
                  >
                    <div className="text-[10px] uppercase tracking-wider text-muted-foreground">
                      {label}
                    </div>
                    <div className="mt-1 text-sm font-semibold">{val}</div>
                  </div>
                ))}
              </div>

              {/* Medications table */}
              <div className="mt-5 overflow-hidden rounded-lg border border-border animate-fadeInUp stagger-4">
                <div className="grid grid-cols-12 gap-2 bg-foreground px-3 py-2 text-[9px] font-semibold uppercase tracking-wider text-background">
                  <div className="col-span-6">Medications</div>
                  <div className="col-span-2 text-right">Avg Qty</div>
                  <div className="col-span-2 text-right">Ins / Rx</div>
                  <div className="col-span-2 text-right">Rx Count</div>
                </div>
                {[
                  ["MOUNJARO 5MG/0.5ML INJ", "2", "$864.34", "56"],
                  ["MOUNJARO 15MG/0.5ML INJ", "2", "$1071.51", "48"],
                  ["MOUNJARO 2.5MG/0.5ML INJ", "2", "$882.20", "47"],
                ].map((r, idx) => (
                  <div
                    key={r[0]}
                    className="grid grid-cols-12 items-center gap-2 border-t border-border px-3 py-2.5 text-xs"
                  >
                    <div className="col-span-6 flex items-center gap-1.5 font-medium">
                      <span className="text-muted-foreground">{idx + 1}</span>
                      <span className="truncate">{r[0]}</span>
                      <span className="rounded bg-success/15 px-1 text-[8px] font-semibold text-success">
                        B
                      </span>
                    </div>
                    <div className="col-span-2 text-right text-muted-foreground">
                      {r[1]}
                    </div>
                    <div className="col-span-2 text-right font-semibold">
                      {r[2]}
                    </div>
                    <div className="col-span-2 text-right font-semibold">
                      {r[3]}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground animate-fadeInUp stagger-5">
                <span>Community-sourced · Updated daily</span>
                <span className="text-foreground">
                  Click a row to expand NDC breakdown
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* NETWORK */}
      <section
        id="inventory-view"
        className="border-b border-border/60 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-[1200px] px-7">
          <div className="text-center">
            <Pill>Inventory Exchange Network</Pill>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
              Move Surplus Stock, Recover Capital
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground animate-fadeInUp stagger-2">
              Find verified surplus inventory at other pharmacies for
              patient-specific transfers — fully compliant with DSCSA and state
              Board of Pharmacy rules. List once, connect, and turn shelved
              stock back into capital.
            </p>
          </div>
          <div className="mt-14 grid gap-4 md:grid-cols-4">
            {[
              [
                Home,
                "Create Pharmacy Groups",
                "Form private networks with trusted pharmacy partners and control visibility.",
              ],
              [
                Phone,
                "Invite Partners",
                "Send secure invitations to pharmacies you want in your collaboration network.",
              ],
              [
                CircleDollarSign,
                "Global or Private Listings",
                "Post inventory to your private group or the broader platform marketplace.",
              ],
              [
                ShieldCheck,
                "Controlled Access",
                "Granular permissions determine who sees what — fully under your control.",
              ],
            ].map(([Icon, t, d]: any, idx) => (
              <div
                key={t}
                className="rounded-2xl border border-border bg-surface p-6 animate-fadeInUp transition-all hover:shadow-lg hover:border-border/80"
                style={{ animationDelay: `${0.1 + idx * 0.1}s` }}
              >
                <div className="grid h-10 w-10 place-items-center rounded-lg border border-border bg-surface-2">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <h4 className="mt-5 font-semibold">{t}</h4>
                <p className="mt-2 text-sm text-muted-foreground">{d}</p>
              </div>
            ))}
          </div>
          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <div className="rounded-2xl border border-border bg-surface p-6 animate-slideInLeft">
              <div className="flex items-start justify-between animate-fadeInUp stagger-0">
                <div>
                  <h4 className="font-semibold">Your Pharmacy Group</h4>
                  <p className="text-xs text-muted-foreground">
                    Midwest Care Network · 4 pharmacies
                  </p>
                </div>
                <button className="rounded-md border border-border px-3 py-1.5 text-xs">
                  + Invite
                </button>
              </div>
              <div className="mt-5 divide-y divide-border">
                {[
                  [
                    "R",
                    "Pharmacy A",
                    "Chicago, IL",
                    "48 listings",
                    "Owner",
                    "owner",
                  ],
                  [
                    "C",
                    "Pharmacy B",
                    "Naperville, IL",
                    "32 listings",
                    "Member",
                    "success",
                  ],
                  ["M", "Pharmacy C", "Evanston, IL", "", "Invited", "warning"],
                  [
                    "F",
                    "Pharmacy D",
                    "Schaumburg, IL",
                    "19 listings",
                    "Member",
                    "success",
                  ],
                ].map((r, idx) => (
                  <div
                    key={r[1]}
                    className="flex items-center gap-3 py-3 animate-fadeInUp"
                    style={{ animationDelay: `${0.1 + idx * 0.1}s` }}
                  >
                    <div className="grid h-9 w-9 place-items-center rounded-lg bg-surface-2 text-sm font-semibold">
                      {r[0]}
                    </div>
                    <div className="flex-1">
                      <div className="text-sm font-medium">{r[1]}</div>
                      <div className="text-xs text-muted-foreground">
                        {r[2]}
                      </div>
                    </div>
                    <div className="text-xs text-muted-foreground">{r[3]}</div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] ${
                        r[5] === "success"
                          ? "bg-success/15 text-success"
                          : r[5] === "warning"
                            ? "bg-warning/15 text-warning"
                            : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {r[4]}
                    </span>
                  </div>
                ))}
              </div>
            </div>
            <div className="rounded-2xl border border-border bg-surface p-6 animate-slideInRight">
              <div className="flex flex-col gap-2 animate-fadeInUp stagger-0 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <h4 className="font-semibold whitespace-nowrap">Inventory Exchange</h4>
                  <p className="text-xs text-muted-foreground whitespace-nowrap">Verified surplus listings · Live</p>
                </div>
                <div className="flex w-fit shrink-0 rounded-md border border-border p-0.5 text-xs">
                  <button className="rounded bg-surface-2 px-2.5 py-1 whitespace-nowrap">Search Network</button>
                  <button className="px-2.5 py-1 text-muted-foreground whitespace-nowrap">My Listings</button>
                </div>
              </div>
              {/* DSCSA compliance banner */}
              <div className="mt-5 flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3 py-2 text-[11px] text-warning animate-fadeInUp stagger-1">
                <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>
                  All transfers must be patient-specific Rx transfers under
                  DSCSA. Controlled substances cannot be listed.
                </span>
              </div>

              {/* Listing card */}
              <div className="mt-4 rounded-xl border border-border bg-surface-2/40 p-4 animate-fadeInUp stagger-2">
                <div className="flex items-start gap-3">
                  <div className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#2d5a3d]/15 text-sm font-bold text-[#2d5a3d]">
                    M
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-semibold leading-tight">
                      Mounjaro 5mg/0.5ml inj
                    </div>
                    <div className="font-mono text-[10px] text-muted-foreground mt-0.5">
                      NDC 00002-1495-80
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full bg-success/15 px-2 py-0.5 text-[10px] font-medium text-success">
                    Active
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-surface-2/60 p-3 text-xs">
                  {[
                    ["Available", "5 units"],
                    ["Expiry", "Jul 2028"],
                    ["Shelf Cost", "$750.00"],
                  ].map(([label, val]) => (
                    <div key={label} className="flex flex-col gap-0.5">
                      <div className="text-[9px] uppercase tracking-wider text-muted-foreground">
                        {label}
                      </div>
                      <div className="font-semibold text-[11px]">{val}</div>
                    </div>
                  ))}
                </div>
                <div className="mt-3 border-t border-border pt-3 space-y-2.5">
                  <div className="flex items-center gap-2">
                    <div className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-surface-2 text-[10px] font-bold">
                      PE
                    </div>
                    <div>
                      <div className="flex items-center gap-1 text-xs font-semibold">
                        Pharmacy E
                        <ShieldCheck className="h-3 w-3 text-success" />
                      </div>
                      <div className="text-[10px] text-muted-foreground">
                        ★ 5.0 · Verified Member
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <button className="flex-1 rounded-md border border-border py-2 text-[11px] text-center hover:bg-surface-2 transition-colors">
                      View Details
                    </button>
                    <button className="flex-1 inline-flex items-center justify-center gap-1 rounded-md bg-foreground py-2 text-[11px] font-medium text-background">
                      Send Request <ArrowRight className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
              <Link
                href="/auth?mode=signup"
                className="mt-4 inline-flex text-xs text-muted-foreground hover:text-foreground animate-fadeInUp stagger-5"
              >
                View all verified listings →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* LEADS */}
      <section id="leads" className="border-b border-border/60 py-16 sm:py-24">
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-12 px-7 lg:grid-cols-2">
          <div className="animate-slideInLeft">
            <Pill>Reimbursement Intelligence</Pill>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl animate-fadeInUp stagger-1">
              Capture High-Value Reimbursement Opportunities
            </h2>
            <p className="mt-4 text-muted-foreground animate-fadeInUp stagger-2">
              Get admin-curated, region-specific reimbursement leads delivered
              straight to your team — high-paying drugs, payer insights, and
              profitable opportunities with the NDC, AWP, and WAC data you need
              to act fast.
            </p>
            <div className="mt-6 space-y-4 text-sm">
              {[
                [
                  Search,
                  "Curated Opportunity Feed",
                  "Admin-published reimbursement leads with the exact drug, NDC, and payer notes you need.",
                ],
                [
                  UserIcon,
                  "Region-Specific Targeting",
                  "Filter announcements by state — New Jersey, New York, and more — so every lead is relevant.",
                ],
                [
                  BarChart3,
                  "Pricing Intelligence",
                  "Every lead includes AWP, WAC, and reimbursement context before you ever fill the script.",
                ],
              ].map(([Icon, t, d]: any, idx) => (
                <div
                  key={t}
                  className="flex items-start gap-3 animate-fadeInUp"
                  style={{ animationDelay: `${0.3 + idx * 0.1}s` }}
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-border bg-surface">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </span>
                  <div>
                    <div className="font-medium">{t}</div>
                    <p className="text-muted-foreground">{d}</p>
                  </div>
                </div>
              ))}
            </div>
            {/* <button className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-5 py-3 text-sm font-medium text-background animate-fadeInUp stagger-6">
              Explore Reimbursement Leads <ArrowRight className="h-4 w-4" />
            </button> */}
          </div>
          <div className="rounded-2xl border border-border bg-surface p-6 animate-slideInRight">
            {/* Header */}
            <div className="flex items-start justify-between gap-3 animate-fadeInUp stagger-0">
              <div className="min-w-0">
                <h4 className="font-semibold truncate">Reimbursement Feed</h4>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Admin-curated · Verified · Updated daily
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                Live
              </span>
            </div>
            {/* Region filter tabs */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {[["All", true], ["New Jersey"], ["New York"]].map(
                ([n, a]: any, idx) => (
                  <span
                    key={n}
                    className={`rounded-full border px-3 py-1 text-xs font-medium animate-fadeInUp cursor-pointer transition-colors ${a ? "border-[#2d5a3d]/40 bg-[#2d5a3d]/10 text-[#2d5a3d]" : "border-border text-muted-foreground hover:text-foreground"}`}
                    style={{ animationDelay: `${0.1 + idx * 0.05}s` }}
                  >
                    {n}
                  </span>
                ),
              )}
            </div>

            {/* Announcement cards */}
            <div className="mt-4 space-y-3">
              {[
                {
                  when: "5d ago",
                  region: "New Jersey",
                  title: "High Reimbursement Opportunity",
                  drug: "DESLORATADINE 0.5mg/ml",
                  sub: "118ml (clarinex)",
                  ndc: "74157-0011-01",
                  awp: "$3,540",
                  wac: "$2,950",
                  notes: "Look into the Clover Health and Nationwide plans.",
                },
                {
                  when: "May 16",
                  region: "New York",
                  title: "Profitable Drug Lead",
                  drug: "FLOTREX 0.25MG",
                  sub: "30CT CHEWABLE TABLET",
                  ndc: "59088-0017-54",
                  awp: "$1,995",
                  wac: "$1,604",
                  notes: "Covered on UHC Dual Complete.",
                },
              ].map((r, idx) => (
                <div
                  key={r.title}
                  className="rounded-xl border border-border bg-surface-2/40 p-4 animate-fadeInUp"
                  style={{ animationDelay: `${0.2 + idx * 0.1}s` }}
                >
                  {/* Author row */}
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className="grid h-6 w-6 shrink-0 place-items-center rounded-full bg-[#2d5a3d]/20 text-[9px] font-bold text-[#2d5a3d]">
                      LS
                    </div>
                    <span className="text-xs font-semibold">Lead Support Team</span>
                    <span className="text-[10px] text-muted-foreground ml-auto">{r.when}</span>
                  </div>

                  {/* Badges */}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <span className="rounded-full bg-muted px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Announcement
                    </span>
                    <span className="rounded-full bg-success/15 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-success">
                      {r.region}
                    </span>
                  </div>

                  {/* Title + drug */}
                  <div className="mt-2.5 text-sm font-semibold leading-snug">{r.title}</div>
                  <div className="text-xs font-medium text-foreground/80 mt-0.5">{r.drug}</div>
                  <div className="text-[11px] text-muted-foreground">{r.sub}</div>

                  {/* Pricing row */}
                  <div className="mt-3 rounded-lg bg-surface-2/60 px-3 py-2 text-[11px] flex flex-wrap items-center gap-x-4 gap-y-1">
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">NDC:</span>
                      <span className="font-mono whitespace-nowrap">{r.ndc}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">AWP:</span>
                      <span className="font-semibold">{r.awp}</span>
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-muted-foreground">WAC:</span>
                      <span className="font-semibold">{r.wac}</span>
                    </div>
                  </div>

                  {/* Notes */}
                  <p className="mt-2 text-[11px] text-muted-foreground leading-relaxed">
                    <span className="font-semibold text-foreground/80">Notes: </span>
                    {r.notes}
                  </p>
                </div>
              ))}
            </div>
            {/* <div className="mt-4 flex items-center justify-between border-t border-border pt-4 text-xs text-muted-foreground animate-fadeInUp stagger-6">
              <span>Showing 2 of 247 opportunities</span>
              <a href="#">View All Leads →</a>
            </div> */}
          </div>
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="border-b border-border/60 py-16 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-7 text-center">
          <Pill>How It Works</Pill>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
            Operational in Three Steps
          </h2>
          <p className="mx-auto mt-4 max-w-xl text-muted-foreground animate-fadeInUp stagger-2">
            From registration to full audit protection in minutes, not months —
            with admin access and dedicated product support every step of the
            way.
          </p>
          <div className="relative mt-14 grid gap-6 md:grid-cols-3">
            {[
              [
                "01",
                "Register Your Pharmacy",
                "Create your AuditProRx account in minutes. Verify your pharmacy and get instant admin access to your secure workspace.",
              ],
              [
                "02",
                "Activate Your Plan",
                "Choose a plan and complete payment securely. Your modules unlock immediately — no setup fees, no waiting, no long-term contracts.",
              ],
              [
                "03",
                "Run the Platform",
                "Generate audit reports, look up drug intelligence, exchange inventory, and track reimbursement leads — backed by dedicated product support.",
              ],
            ].map(([n, t, d], idx) => (
              <div
                key={n}
                className="text-left animate-fadeInUp"
                style={{ animationDelay: `${0.1 + idx * 0.15}s` }}
              >
                <div className="mb-4 flex items-center gap-3">
                  <span className="grid h-10 w-10 place-items-center rounded-full border border-border bg-surface text-xs font-mono">
                    {n}
                  </span>
                  <span className="h-px flex-1 border-t border-dashed border-border" />
                </div>
                <div className="rounded-2xl border border-border bg-surface p-6 flex flex-col h-3/4 transition-all hover:shadow-lg hover:border-border/80">
                  <h4
                    className="font-semibold animate-fadeInUp"
                    style={{ animationDelay: `${0.2 + idx * 0.15}s` }}
                  >
                    {t}
                  </h4>
                  <p
                    className="mt-2 text-sm text-muted-foreground animate-fadeInUp"
                    style={{ animationDelay: `${0.3 + idx * 0.15}s` }}
                  >
                    {d}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="border-b border-border/60 py-16 sm:py-24">
        <div className="mx-auto max-w-[1200px] px-7 text-center">
          <Pill>Client Testimonials</Pill>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
            Trusted by Pharmacy Leaders
          </h2>
          <p className="mt-4 text-muted-foreground animate-fadeInUp stagger-2">
            Hear from the pharmacy operators who rely on AuditProRx every day.
          </p>
          <div className="mt-14 grid gap-5 md:grid-cols-3">
            {testimonials.map((t, idx) => (
              <div
                key={t.initials}
                className="rounded-2xl border border-border bg-surface p-6 text-left animate-fadeInUp transition-all hover:shadow-lg hover:border-border/80"
                style={{ animationDelay: `${0.1 + idx * 0.15}s` }}
              >
                <div
                  className="flex gap-0.5 animate-fadeInUp"
                  style={{ animationDelay: `${0.15 + idx * 0.15}s` }}
                >
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="h-3.5 w-3.5 fill-foreground text-foreground"
                    />
                  ))}
                </div>
                <p
                  className="mt-4 text-sm leading-relaxed animate-fadeInUp"
                  style={{ animationDelay: `${0.2 + idx * 0.15}s` }}
                >
                  <span className="text-lg font-serif">"</span>
                  {t.quote}
                  <span className="text-lg font-serif">"</span>
                </p>
                <div
                  className="mt-6 flex items-center gap-3 border-t border-border pt-4 animate-fadeInUp"
                  style={{ animationDelay: `${0.25 + idx * 0.15}s` }}
                >
                  <div
                    className={`h-9 w-9 rounded-full bg-gradient-to-br ${t.gradient} flex items-center justify-center text-sm font-bold text-white`}
                  >
                    {t.initials}
                  </div>
                  <div>
                    <div className="text-sm font-medium">{t.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {t.role}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* SUPPORT */}
      <section
        id="support"
        className="border-b border-border/60 py-16 sm:py-24"
      >
        <div className="mx-auto grid max-w-[1200px] grid-cols-1 items-start gap-12 px-7 lg:grid-cols-2">
          <div className="animate-slideInLeft">
            <Pill>Enterprise Support</Pill>
            <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl animate-fadeInUp stagger-1">
              Expert Pharmacy Support, When You Need It
            </h2>
            <p className="mt-4 text-muted-foreground animate-fadeInUp stagger-2">
              Our dedicated pharmacy operations team is available Monday through
              Friday, 9 AM to 5 PM, to provide remote assistance, guided
              walkthroughs, and immediate issue resolution.
            </p>
            <ul className="mt-6 space-y-3 text-sm">
              {[
                "Remote screen-share assistance with certified pharmacy specialists",
                "Step-by-step audit workflow guidance",
                "Priority issue escalation for urgent audit deadlines",
                "Dedicated account manager for enterprise accounts",
              ].map((f, idx) => (
                <li
                  key={f}
                  className="flex items-center gap-3 animate-fadeInUp"
                  style={{ animationDelay: `${0.3 + idx * 0.1}s` }}
                >
                  <span className="grid h-5 w-5 place-items-center rounded-full bg-surface-2">
                    <Check className="h-3 w-3 text-success" />
                  </span>
                  {f}
                </li>
              ))}
            </ul>
            <button
              onClick={downloadScreenConnect}
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-5 py-3 text-sm font-medium text-background hover:from-white animate-fadeInUp stagger-7 transition-all"
            >
              <Download className="h-4 w-4" /> Download Support Access File
            </button>
            <p className="mt-3 text-xs text-muted-foreground animate-fadeInUp stagger-8">
              Initiates a secure remote assistance session with our team via
              ScreenConnect.
            </p>
          </div>
          <div className="rounded-2xl border border-border bg-surface p-6 animate-slideInRight">
            {/* Header */}
            <div className="flex items-center justify-between gap-2 animate-fadeInUp stagger-0">
              <div>
                <h4 className="font-semibold whitespace-nowrap">Remote Assistance</h4>
                <p className="text-xs text-muted-foreground mt-0.5 whitespace-nowrap">
                  Mon–Fri · 9AM–5PM EST
                </p>
              </div>
              <span className="shrink-0 inline-flex items-center gap-1.5 rounded-full border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-medium text-success animate-pulseGlow">
                <span className="h-1.5 w-1.5 rounded-full bg-success" />
                Support Online
              </span>
            </div>

            {/* Options */}
            <div className="mt-5 space-y-2.5">
              {[
                [
                  Monitor,
                  "Remote Screen Share",
                  "A specialist connects directly to walk you through any workflow step-by-step.",
                  "Most Popular",
                ],
                [
                  Phone,
                  "Phone Support",
                  "Direct line to a certified pharmacy operations specialist.",
                  "",
                ],
                [
                  ClipboardList,
                  "Priority Ticket",
                  "Submit a detailed request for same-business-day resolution.",
                  "",
                ],
              ].map(([Icon, t, d, b]: any, idx) => (
                <div
                  key={t}
                  className="flex items-start gap-3 rounded-xl border border-border bg-surface-2 p-4 animate-fadeInUp transition-colors hover:border-[#2d5a3d]/40 hover:bg-surface-2/80 cursor-pointer"
                  style={{ animationDelay: `${0.1 + idx * 0.1}s` }}
                >
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-surface mt-0.5">
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold">{t}</span>
                      {b && (
                        <span className="shrink-0 rounded-full bg-[#2d5a3d] px-2 py-0.5 text-[10px] font-semibold text-white">
                          {b}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">{d}</p>
                  </div>
                  <ArrowRight className="h-4 w-4 shrink-0 text-muted-foreground mt-1" />
                </div>
              ))}
            </div>

            {/* Footer note */}
            <div className="mt-4 flex items-start gap-2 rounded-lg bg-surface-2/50 px-3 py-2.5 text-xs text-muted-foreground animate-fadeInUp stagger-4">
              <Shield className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>All sessions are encrypted, HIPAA-compliant, and session-logged.</span>
            </div>
          </div>
        </div>
      </section>

      {/* PRICING */}
      <section
        id="pricing"
        className="border-b border-border/60 py-16 sm:py-24"
      >
        <div className="mx-auto max-w-[1280px] px-7 text-center">
          <Pill>Pricing</Pill>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
            Transparent, Scalable Pricing
          </h2>
          <p className="mt-4 text-muted-foreground animate-fadeInUp stagger-2">
            Start with what you need. Scale as your pharmacy group grows.
          </p>
          {/* <div className="mt-14 grid items-stretch gap-6 md:grid-cols-3 max-w-8xl mx-auto">
            {plans.map((p, idx) => (
              <div
                key={p.id}
                className={`relative flex flex-col rounded-2xl border p-7 text-left animate-fadeInUp transition-all duration-300 ease-out ${
                  p.highlighted
                    ? "h-[max-content] border-zinc-600 bg-gradient-to-b from-zinc-900 to-black ring-1 ring-zinc-500/50 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.75)] md:scale-[1.03] md:-my-2 hover:-translate-y-1 hover:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
                    : "border-zinc-800 bg-surface hover:-translate-y-1 hover:border-zinc-600 hover:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.55)]"
                }`}
                style={{ animationDelay: `${0.1 + idx * 0.15}s` }}
              >
                <div
                  className={`absolute inset-x-0 top-0 h-px ${
                    p.highlighted
                      ? "bg-gradient-to-r from-transparent via-zinc-300 to-transparent"
                      : "bg-gradient-to-r from-transparent via-zinc-700 to-transparent"
                  }`}
                />

                {p.highlighted && (
                  <span className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-zinc-300/20 bg-gradient-to-b from-zinc-100 to-zinc-300 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-black shadow-lg">
                    {(p as any).badge ?? "Most Popular"}
                  </span>
                )}

                <div
                  className="flex items-center gap-2 animate-fadeInUp"
                  style={{ animationDelay: `${0.15 + idx * 0.15}s` }}
                >
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400 transition-colors duration-300">
                    {p.name}
                  </span>
                </div>

                <div
                  className="mt-5 flex items-baseline gap-1 animate-fadeInUp"
                  style={{ animationDelay: `${0.2 + idx * 0.15}s` }}
                >
                  <span
                    className={`font-semibold tracking-tight ${
                      p.highlighted ? "text-5xl" : "text-4xl"
                    }`}
                  >
                    {p.price}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {p.period}
                  </span>
                </div>

                {(p as any).savings && (
                  <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                    <Zap className="h-3 w-3" />
                    {(p as any).savings}
                  </span>
                )}

                <p
                  className="mt-3 text-sm leading-relaxed text-muted-foreground animate-fadeInUp"
                  style={{ animationDelay: `${0.25 + idx * 0.15}s` }}
                >
                  {p.description}
                </p>

                <ul className="mt-6 space-y-3 text-sm">
                  {p.features.map((f, fIdx) => (
                    <li
                      key={f}
                      className="flex items-start gap-2.5 animate-fadeInUp"
                      style={{
                        animationDelay: `${0.3 + fIdx * 0.05 + idx * 0.15}s`,
                      }}
                    >
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                          p.highlighted ? "bg-emerald-500/15" : "bg-zinc-800"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 text-success" />
                      </span>

                      <span
                        className={
                          fIdx === 0
                            ? "font-semibold text-zinc-200 transition-colors duration-300"
                            : "text-foreground/90"
                        }
                      >
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href="https://www.auditprorx.com/auth"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto w-full block"
                >
                  <button
                    className={`w-full mt-7 rounded-lg px-4 py-3 text-sm font-medium transition-all duration-300 animate-fadeInUp ${
                      p.highlighted
                        ? "bg-gradient-to-b from-zinc-100 to-zinc-300 text-black shadow-md hover:from-white hover:to-zinc-200 hover:shadow-xl"
                        : "border border-zinc-700 bg-transparent text-foreground hover:border-zinc-500 hover:bg-zinc-900/50"
                    }`}
                    style={{ animationDelay: `${0.6 + idx * 0.15}s` }}
                  >
                    {p.highlighted ? "Get Full Access" : "Get Started"}
                  </button>
                </Link>
              </div>
            ))}
          </div> */}
          <div className="mt-14 grid items-stretch gap-6 md:grid-cols-3 max-w-8xl mx-auto">
            {plans.map((p, idx) => (
              <div
                key={p.id}
                className={`relative flex flex-col rounded-2xl border p-7 text-left animate-fadeInUp transition-all duration-300 ease-out ${
                  p.highlighted
                    ? "h-[max-content] border-zinc-600 bg-gradient-to-b from-zinc-900 to-black ring-1 ring-zinc-500/50 shadow-[0_20px_60px_-20px_rgba(0,0,0,0.75)] md:scale-[1.03] md:-my-2 hover:-translate-y-1 hover:shadow-[0_30px_80px_-20px_rgba(0,0,0,0.85)]"
                    : "border-zinc-800 bg-surface hover:-translate-y-1 hover:border-zinc-600 hover:shadow-[0_20px_50px_-15px_rgba(0,0,0,0.55)]"
                }`}
                style={{ animationDelay: `${0.1 + idx * 0.15}s` }}
              >
                {/* Premium Top Accent */}
                <div
                  className={`absolute inset-x-0 top-0 h-px ${
                    p.highlighted
                      ? "bg-gradient-to-r from-transparent via-zinc-300 to-transparent"
                      : "bg-gradient-to-r from-transparent via-zinc-700 to-transparent"
                  }`}
                />

                {p.highlighted && (
                  <span className="absolute -top-3 left-1/2 z-20 -translate-x-1/2 rounded-full border border-zinc-300/20 bg-gradient-to-b from-zinc-100 to-zinc-300 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-black shadow-lg">
                    {(p as any).badge ?? "Most Popular"}
                  </span>
                )}

                <div
                  className="flex items-center gap-2 animate-fadeInUp"
                  style={{ animationDelay: `${0.15 + idx * 0.15}s` }}
                >
                  <span className="text-xs font-semibold uppercase tracking-[0.16em] text-zinc-400 transition-colors duration-300">
                    {p.name}
                  </span>
                </div>

                <div
                  className="mt-5 flex items-baseline gap-1 animate-fadeInUp"
                  style={{ animationDelay: `${0.2 + idx * 0.15}s` }}
                >
                  <span
                    className={`font-semibold tracking-tight ${
                      p.highlighted ? "text-5xl" : "text-4xl"
                    }`}
                  >
                    {p.price}
                  </span>
                  <span className="text-sm text-muted-foreground">
                    {p.period}
                  </span>
                </div>

                {/* NEW: 14-day free trial badge */}
                {(p as any).trial && (
                  <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-sky-500/20 bg-sky-500/10 px-3 py-1 text-[11px] font-semibold text-sky-300">
                    {/* <Sparkles className="h-3 w-3" /> */}
                    {(p as any).trial}
                  </span>
                )}

                {/* Existing savings/value badge (now used by Full Access) */}
                {/* {(p as any).savings && (
                  <span className="mt-2 inline-flex w-fit items-center gap-1.5 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1 text-[11px] font-semibold text-emerald-300">
                    <Zap className="h-3 w-3" />
                    {(p as any).savings}
                  </span>
                )} */}

                <p
                  className="mt-3 text-sm leading-relaxed text-muted-foreground animate-fadeInUp"
                  style={{ animationDelay: `${0.25 + idx * 0.15}s` }}
                >
                  {p.description}
                </p>

                {/* NEW: Value note for Full Access — quietly reinforces what's bundled */}
                {(p as any).valueNote && (
                  <p className="mt-2 text-xs leading-relaxed text-emerald-300/80 italic">
                    {(p as any).valueNote}
                  </p>
                )}

                <ul className="mt-6 space-y-3 text-sm">
                  {p.features.map((f, fIdx) => (
                    <li
                      key={f}
                      className="flex items-start gap-2.5 animate-fadeInUp"
                      style={{
                        animationDelay: `${0.3 + fIdx * 0.05 + idx * 0.15}s`,
                      }}
                    >
                      <span
                        className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full transition-all duration-300 ${
                          p.highlighted ? "bg-emerald-500/15" : "bg-zinc-800"
                        }`}
                      >
                        <Check className="h-3.5 w-3.5 text-success" />
                      </span>

                      <span
                        className={
                          fIdx === 0
                            ? "font-semibold text-zinc-200 transition-colors duration-300"
                            : "text-foreground/90"
                        }
                      >
                        {f}
                      </span>
                    </li>
                  ))}
                </ul>

                <Link
                  href={`/auth?mode=signup&plan=${p.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-auto w-full block"
                >
                  <button
                    className={`${p.price === "$399" ? "mt-6" : "mt-4"} w-full rounded-lg px-4 py-3 text-sm font-medium transition-all duration-300 animate-fadeInUp ${
                      p.highlighted
                        ? "bg-gradient-to-b from-zinc-100 to-zinc-300 text-black shadow-md hover:from-white hover:to-zinc-200 hover:shadow-xl"
                        : "border border-zinc-700 bg-transparent text-foreground hover:border-zinc-500 hover:bg-zinc-900/50"
                    }`}
                    style={{ animationDelay: `${0.6 + idx * 0.15}s` }}
                  >
                    {p.highlighted ? "Get Full Access" : "Get Started"}
                  </button>
                </Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* COMPLIANCE */}
      <section className="border-b border-border/60 py-14 sm:py-20">
        <div className="mx-auto max-w-[1200px] px-7">
          <p className="text-center text-xs tracking-[0.3em] text-muted-foreground/70 animate-fadeInUp stagger-0">
            SECURITY & COMPLIANCE STANDARDS
          </p>
          <div className="mt-10 grid grid-cols-2 gap-4 md:grid-cols-6">
            {[
              [Shield, "HIPAA Compliant", "Fully certified"],
              [ShieldCheck, "SOC 2 Type II", "Audit verified"],
              [Lock, "AES-256 Encryption", "All data at rest"],
              [TimerReset, "99.9% Uptime SLA", "Enterprise grade"],
              [UserIcon, "PHI Protected", "Zero-trust model"],
              [ClipboardList, "DEA Compliant", "Drug data standards"],
            ].map(([Icon, t, d]: any, idx) => (
              <div
                key={t}
                className="rounded-2xl border border-border bg-surface p-5 text-center animate-fadeInUp transition-all hover:shadow-md hover:border-border/80"
                style={{ animationDelay: `${0.1 + idx * 0.08}s` }}
              >
                <div className="mx-auto grid h-10 w-10 place-items-center rounded-lg bg-surface-2">
                  <Icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <div className="mt-4 text-sm font-medium">{t}</div>
                <div className="text-xs text-muted-foreground">{d}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="border-b border-border/60 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl px-7 text-center">
          <Pill>Get Started</Pill>
          <h2 className="mt-6 text-3xl font-semibold tracking-tight sm:text-4xl md:text-5xl animate-fadeInUp stagger-1">
            Ready to Protect Your Pharmacy Revenue?
          </h2>
          <p className="mx-auto mt-5 max-w-4xl text-muted-foreground animate-fadeInUp stagger-2 text-lg leading-relaxed">
            Join {stats[2][0]}+ pharmacy groups using AuditProRx to automate
            audits, protect revenue, and gain competitive intelligence. Schedule
            a personalized walkthrough with our team.
          </p>
          <div className="mt-9 flex items-center justify-center gap-3 animate-fadeInUp stagger-3 flex-wrap">
            <button
              onClick={scheduleConsultation}
              className="inline-flex items-center gap-2 rounded-lg bg-gradient-to-b from-zinc-100 to-zinc-300 px-5 py-3 text-sm font-medium text-background"
            >
              Schedule an Operational Efficiency Review{" "}
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={handleRequestInfo}
              className="rounded-lg border border-border bg-surface px-5 py-3 text-sm"
            >
              Request Info
            </button>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-6 text-xs text-muted-foreground">
            {[
              "No long-term contracts",
              "HIPAA-compliant from day one",
              "Onboard in under 24 hours",
            ].map((t, idx) => (
              <span
                key={t}
                className="inline-flex items-center gap-2 animate-fadeInUp"
                style={{ animationDelay: `${0.4 + idx * 0.1}s` }}
              >
                <Check className="h-3 w-3 text-success" />
                {t}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* FOOTER */}
      <Footer />
      {/* <footer className="py-14">
        <div className="mx-auto grid max-w-[1280px] grid-cols-2 gap-8 px-4 sm:gap-10 sm:px-7 md:grid-cols-6">
          <div className="col-span-2">
            <Logo />
            <p className="mt-4 max-w-xs text-sm text-muted-foreground">
              The enterprise pharmacy operations platform trusted by pharmacy
              groups nationwide.
            </p>
            <div className="mt-5 flex gap-2">
              {[
                {
                  Icon: Twitter,
                  href: "https://x.com/auditprorx",
                  label: "AuditProRx on X (Twitter)",
                },
                {
                  Icon: Linkedin,
                  href: "https://www.linkedin.com/company/auditprorx/",
                  label: "AuditProRx on LinkedIn",
                },
              ].map(({ Icon, href, label }, i) => (
                <a
                  key={i}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer me"
                  aria-label={label}
                  className="grid h-8 w-8 place-items-center rounded-md border border-border bg-surface text-muted-foreground hover:text-foreground transition-colors animate-fadeInUp"
                  style={{ animationDelay: `${i * 0.1}s` }}
                >
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>
          {[
            [
              "Platform",
              [
                "Audit Management",
                "Drug Lookup",
                "Audit Reports",
                "Pharmacy Network",
                "Analytics",
                "Pricing",
              ],
            ],
            ["Company", ["About Us", "Careers", "Blog", "Press", "Contact"]],
            [
              "Legal",
              [
                "Privacy Policy",
                "Terms of Service",
                "Cancellation Policy",
                "HIPAA Policy",
              ],
            ],
            [
              "Support",
              [
                "Documentation",
                "Help Center",
                "System Status",
                "Remote Assistance",
              ],
            ],
          ].map(([t, items]: any) => (
            <div key={t}>
              <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                {t}
              </div>
              <ul className="mt-4 space-y-2 text-sm">
                {items.map((i: string) => {
                  // Links that have real pages keep redirecting to them.
                  // Links without a page (e.g. HIPAA Policy) point to "#".
                  const livePages = [
                    "Privacy Policy",
                    "Terms of Service",
                    "Cancellation Policy",
                  ];
                  const href = livePages.includes(i)
                    ? `/${i.toLowerCase().replace(/\s+/g, "-")}`
                    : "#";
                  return (
                    <li key={i}>
                      <a
                        href={href}
                        className="text-foreground/80 hover:text-foreground transition-colors animate-fadeInUp"
                      >
                        {i}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
        <div className="mx-auto mt-12 flex max-w-[1280px] flex-col items-center gap-4 border-t border-border px-4 pt-6 text-center text-xs text-muted-foreground sm:flex-row sm:justify-between sm:px-7 sm:text-left">
          <span>© {currentYear} AuditProRx. All rights reserved.</span>
          <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 animate-fadeInUp stagger-0">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              All systems operational
            </span>
            <span>HIPAA Compliant Platform</span>
          </div>
        </div>
      </footer> */}

      {/* Floating circular FAQ button */}
      <button
        onClick={() => setIsFaqOpen(true)}
        aria-label="Open FAQs"
        className="fixed bottom-6 right-6 z-40 grid h-14 w-14 place-items-center rounded-full bg-gradient-to-br from-zinc-100 to-zinc-300 text-background shadow-[0_10px_30px_-8px_rgba(0,0,0,0.5)] ring-1 ring-white/10 transition-transform hover:scale-110 active:scale-95 animate-fadeInUp"
      >
        <HelpCircle className="h-7 w-7" />
        <span className="absolute inset-0 rounded-full ring-2 ring-white/20 animate-ping opacity-40" />
      </button>

      {/* FAQ Modal */}
      {isFaqOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-fadeInUp"
          onClick={() => setIsFaqOpen(false)}
        >
          <div
            className="relative w-full max-w-2xl rounded-2xl border border-border bg-surface p-7 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setIsFaqOpen(false)}
              aria-label="Close FAQs"
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full border border-border bg-surface-2 text-muted-foreground hover:text-foreground transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-3">
              <div className="grid h-10 w-10 place-items-center rounded-full bg-gradient-to-br from-zinc-100 to-zinc-300 text-background">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-xl font-semibold tracking-tight">
                  Frequently Asked Questions
                </h3>
                <p className="text-xs text-muted-foreground">
                  Quick answers about AuditProRx
                </p>
              </div>
            </div>

            <div className="no-scrollbar mt-6 max-h-[70vh] space-y-2 overflow-y-auto">
              {faqs.map((f, idx) => {
                const open = openFaqIdx === idx;
                return (
                  <div
                    key={f.q}
                    className="rounded-lg border border-border bg-surface-2/40"
                  >
                    <button
                      onClick={() => setOpenFaqIdx(open ? null : idx)}
                      className="flex w-full items-center justify-between gap-4 px-4 py-3 text-left text-sm font-medium"
                    >
                      <span>{f.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-muted-foreground transition-transform ${open ? "rotate-180" : ""}`}
                      />
                    </button>
                    {open && (
                      <div className="px-4 pb-4 text-sm text-muted-foreground animate-fadeInUp">
                        {f.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
