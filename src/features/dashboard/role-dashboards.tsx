import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Users, Stethoscope, Activity, TrendingUp } from "lucide-react";

const adminStats = [
  {
    title: "Total Users",
    value: "2,541",
    change: "+12% this month",
    icon: Users,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    title: "Active Providers",
    value: "84",
    change: "+3 joined",
    icon: Stethoscope,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    title: "Appointments Today",
    value: "147",
    change: "+18% vs yesterday",
    icon: Activity,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
  },
  {
    title: "Revenue (MTD)",
    value: "$48,290",
    change: "+7.4% target",
    icon: TrendingUp,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
];

const providerStats = [
  {
    title: "My Patients",
    value: "38",
    change: "+2 this week",
    icon: Users,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    title: "Today's Appointments",
    value: "9",
    change: "3 remaining",
    icon: Activity,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    title: "Pending Reviews",
    value: "5",
    change: "Action needed",
    icon: Stethoscope,
    color: "text-amber-500",
    bg: "bg-amber-500/10",
  },
];

const patientStats = [
  {
    title: "Next Appointment",
    value: "Apr 8",
    change: "Dr. Smith — 10:00 AM",
    icon: Activity,
    color: "text-blue-500",
    bg: "bg-blue-500/10",
  },
  {
    title: "Prescriptions",
    value: "3",
    change: "1 needs refill",
    icon: Stethoscope,
    color: "text-emerald-500",
    bg: "bg-emerald-500/10",
  },
  {
    title: "Health Score",
    value: "87/100",
    change: "+4 pts this month",
    icon: TrendingUp,
    color: "text-violet-500",
    bg: "bg-violet-500/10",
  },
];

function StatCard({
  title,
  value,
  change,
  icon: Icon,
  color,
  bg,
}: {
  title: string;
  value: string;
  change: string;
  icon: React.ElementType;
  color: string;
  bg: string;
}) {
  return (
    <Card className="hover:shadow-md transition-shadow duration-200">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className={`p-2 rounded-lg ${bg}`}>
          <Icon className={`h-4 w-4 ${color}`} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold tracking-tight">{value}</div>
        <p className="text-xs text-muted-foreground mt-1">{change}</p>
      </CardContent>
    </Card>
  );
}

export function AdminDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Badge variant="destructive" className="text-xs">
          ADMIN
        </Badge>
        <span className="text-sm text-muted-foreground">
          Full platform overview
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {adminStats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Registrations</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              User list will render here once connected to the database.
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Platform Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">
              Charts will render here once analytics data is connected.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export function ProviderDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Badge className="text-xs">PROVIDER</Badge>
        <span className="text-sm text-muted-foreground">
          Your clinical overview
        </span>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {providerStats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Today&apos;s Schedule</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Appointment schedule will render here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}

export function PatientDashboard() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2">
        <Badge variant="secondary" className="text-xs">
          PATIENT
        </Badge>
        <span className="text-sm text-muted-foreground">Your health hub</span>
      </div>
      <div className="grid gap-4 sm:grid-cols-3">
        {patientStats.map((stat) => (
          <StatCard key={stat.title} {...stat} />
        ))}
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Your health activity will appear here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
