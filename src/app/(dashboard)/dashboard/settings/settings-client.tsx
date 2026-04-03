"use client";

import { useState } from "react";
import {
  Building,
  Users,
  SlidersHorizontal,
  Bot,
  MessageSquare,
  CreditCard,
  FileText,
  BarChart3,
  ShoppingCart,
  Megaphone,
  Plug,
  ShoppingBag,
  Code,
  Settings,
  Wallet,
  ChevronDown,
} from "lucide-react";

type SettingsSection = {
  key: string;
  title: string;
  description: string;
  icon: typeof Building;
};

const SECTIONS: SettingsSection[] = [
  {
    key: "profile",
    title: "Profile",
    description: "Manage business location and details",
    icon: Building,
  },
  {
    key: "account",
    title: "Account Settings",
    description: "Configure roles, branches, departments, and users",
    icon: Users,
  },
  {
    key: "features",
    title: "Feature Settings",
    description: "Customize leads, appointments, referrals, notifications",
    icon: SlidersHorizontal,
  },
  {
    key: "ai",
    title: "AI Settings",
    description: "Configure AI rules, media, profile builder, and bot flow",
    icon: Bot,
  },
  {
    key: "channels",
    title: "Channels",
    description: "Manage WhatsApp channel and web bot settings",
    icon: MessageSquare,
  },
  {
    key: "billing",
    title: "Billing & Subscription",
    description: "View subscription details and credit logs",
    icon: CreditCard,
  },
  {
    key: "audit",
    title: "Audit",
    description: "Access system audit logs and history",
    icon: FileText,
  },
  {
    key: "reports",
    title: "Reports",
    description: "View analytics for leads, promotions, and commerce",
    icon: BarChart3,
  },
  {
    key: "commerce",
    title: "Commerce Setting",
    description: "Configure commerce settings and manage inventory",
    icon: ShoppingCart,
  },
  {
    key: "promotions",
    title: "Promotions",
    description: "Manage promotion settings and campaigns",
    icon: Megaphone,
  },
  {
    key: "integrations",
    title: "Integrations",
    description: "Configure plugins and manage integrations",
    icon: Plug,
  },
  {
    key: "shopify",
    title: "Shopify",
    description: "Manage Shopify configuration and analytics",
    icon: ShoppingBag,
  },
  {
    key: "restapi",
    title: "REST API",
    description: "Access API keys and documentation",
    icon: Code,
  },
  {
    key: "custom",
    title: "Custom Settings",
    description: "Manage WhatsApp custom forms",
    icon: Settings,
  },
  {
    key: "payments",
    title: "Payments",
    description: "Configure payments and payment methods",
    icon: Wallet,
  },
];

export function SettingsClient() {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const toggleSection = (key: string) => {
    setExpandedSection((prev) => (prev === key ? null : key));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground mt-1">
          Manage your application configuration and preferences
        </p>
      </div>

      {/* Accordion sections */}
      <div className="space-y-2">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const isExpanded = expandedSection === section.key;

          return (
            <div
              key={section.key}
              className="rounded-lg border border-input bg-card overflow-hidden"
            >
              <button
                onClick={() => toggleSection(section.key)}
                className="w-full flex items-center gap-4 p-4 text-left hover:bg-muted/30 transition-colors"
              >
                <div className="rounded-lg bg-muted p-2.5 flex-shrink-0">
                  <Icon className="h-5 w-5 text-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-semibold text-foreground">{section.title}</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">{section.description}</p>
                </div>
                <ChevronDown
                  className={`h-5 w-5 text-muted-foreground flex-shrink-0 transition-transform duration-200 ${
                    isExpanded ? "rotate-180" : ""
                  }`}
                />
              </button>

              <div
                className="transition-all duration-200 ease-in-out overflow-hidden"
                style={{
                  maxHeight: isExpanded ? "200px" : "0px",
                  opacity: isExpanded ? 1 : 0,
                }}
              >
                <div className="px-4 pb-4">
                  <div className="rounded-lg border border-dashed border-input bg-muted/30 p-6">
                    <p className="text-sm text-muted-foreground text-center">
                      Configure {section.title.toLowerCase()} settings here. This section is under
                      development.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
