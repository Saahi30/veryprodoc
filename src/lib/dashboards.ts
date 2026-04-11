export type Dashboard = {
  slug: string;
  title: string;
  description: string;
  accent: string;
};

export const dashboards: Dashboard[] = [
  {
    slug: "patient-engagement-crm",
    title: "Patient Engagement CRM",
    description: "Manage patient communication, follow-ups, and relationships.",
    accent: "from-sky-500 to-blue-600",
  },
  {
    slug: "patient-retention-engine",
    title: "Patient Retention Engine",
    description: "Track churn signals and run retention campaigns.",
    accent: "from-violet-500 to-purple-600",
  },
  {
    slug: "partner-referral-management",
    title: "Partner & Referral Management",
    description: "Track referrals, partners, and attribution.",
    accent: "from-emerald-500 to-teal-600",
  },
  {
    slug: "preventive-care-platform",
    title: "Preventive Care Platform",
    description: "Schedule screenings and manage preventive workflows.",
    accent: "from-amber-500 to-orange-600",
  },
  {
    slug: "health-commerce-platform",
    title: "Health Commerce Platform",
    description: "Sell health products and services end-to-end.",
    accent: "from-rose-500 to-pink-600",
  },
];

export function getDashboard(slug: string) {
  return dashboards.find((d) => d.slug === slug);
}
