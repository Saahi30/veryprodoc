"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { KpiCard } from "@/components/ui/kpi-card";
import { ChartExportMenu } from "@/components/ui/chart-export-menu";
import { DateRangePicker } from "@/components/ui/date-range-picker";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  MessageSquare,
  Clock,
  Users,
  Download,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";

// ── Types ──

type ChannelBreakdown = {
  channel: string;
  count: number;
  percentage: number;
};

type TrendEntry = {
  date: string;
  WHATSAPP: number;
  WEBCHAT: number;
  VOICE: number;
};

type HourEntry = {
  hour: number;
  label: string;
  count: number;
};

type RecentConversation = {
  id: string;
  contactName: string;
  agentName: string;
  status: string;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
};

type ChannelConversations = {
  channel: string;
  conversations: RecentConversation[];
};

type DashboardData = {
  totalConversations: number;
  totalConversationsChange: number;
  peakTime: string;
  activeUsers: number;
  activeUsersChange: number;
  channelBreakdown: ChannelBreakdown[];
  conversationTrends: TrendEntry[];
  conversationsByHour: HourEntry[];
  topConversations: ChannelConversations[];
};

// ── Constants ──

const CHANNEL_COLORS: Record<string, string> = {
  WHATSAPP: "#25D366",
  WEBCHAT: "#3B82F6",
  VOICE: "#8B5CF6",
};

const CHANNEL_LABELS: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  WEBCHAT: "WebChat",
  VOICE: "Voice",
};

// ── Component ──

export function AnalyticsClient() {
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);

  const trendsChartRef = useRef<SVGSVGElement | null>(null);
  const hourlyChartRef = useRef<SVGSVGElement | null>(null);
  const pieChartRef = useRef<SVGSVGElement | null>(null);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (startDate) params.set("startDate", startDate);
      if (endDate) params.set("endDate", endDate);
      const res = await fetch(`/api/crm/dashboard?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setData(json.data);
      }
    } catch (err) {
      console.error("Failed to fetch analytics", err);
    } finally {
      setLoading(false);
    }
  }, [startDate, endDate]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExportAll = () => {
    if (!data) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `analytics-export-${format(new Date(), "yyyy-MM-dd")}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-20 text-muted-foreground">
        Failed to load analytics data.
      </div>
    );
  }

  const changeType = (val: number) =>
    val > 0 ? "positive" : val < 0 ? "negative" : "neutral";

  const changeText = (val: number) =>
    val > 0 ? `+${val}% vs previous period` : val < 0 ? `${val}% vs previous period` : "No change";

  // Format trends dates for display
  const formattedTrends = data.conversationTrends.map((t) => ({
    ...t,
    dateLabel: format(new Date(t.date), "MMM dd"),
  }));

  return (
    <div className="space-y-6">
      {/* ── Date Range Filter ── */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <DateRangePicker
          startDate={startDate}
          endDate={endDate}
          onStartChange={setStartDate}
          onEndChange={setEndDate}
          onClear={() => {
            setStartDate("");
            setEndDate("");
          }}
        />
        <Button variant="outline" size="sm" onClick={handleExportAll}>
          <Download className="h-4 w-4 mr-2" />
          Export All Data
        </Button>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <KpiCard
          title="Total Conversations"
          value={data.totalConversations.toLocaleString()}
          change={changeText(data.totalConversationsChange)}
          changeType={changeType(data.totalConversationsChange)}
          icon={MessageSquare}
          iconColor="text-blue-600"
          iconBg="bg-blue-100"
        />
        <KpiCard
          title="Peak Time"
          value={data.peakTime}
          icon={Clock}
          iconColor="text-amber-600"
          iconBg="bg-amber-100"
        />
        <KpiCard
          title="Active Users"
          value={data.activeUsers.toLocaleString()}
          change={changeText(data.activeUsersChange)}
          changeType={changeType(data.activeUsersChange)}
          icon={Users}
          iconColor="text-emerald-600"
          iconBg="bg-emerald-100"
        />
      </div>

      {/* ── Channel Breakdown ── */}
      <div>
        <h2 className="text-lg font-semibold mb-3">Channel Breakdown</h2>
        <div className="grid gap-4 sm:grid-cols-3">
          {data.channelBreakdown.map((ch) => (
            <Card key={ch.channel} className="hover:shadow-md transition-shadow">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {CHANNEL_LABELS[ch.channel] ?? ch.channel}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-end justify-between">
                  <div>
                    <div className="text-2xl font-bold">{ch.count.toLocaleString()}</div>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {ch.percentage}% of total
                    </p>
                  </div>
                  <div
                    className="h-10 w-10 rounded-full flex items-center justify-center"
                    style={{ backgroundColor: `${CHANNEL_COLORS[ch.channel]}20` }}
                  >
                    <div
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: CHANNEL_COLORS[ch.channel] }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* ── Conversation Trends (Stacked Area Chart) ── */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Conversation Trends</CardTitle>
          <ChartExportMenu
            chartRef={trendsChartRef}
            filename="conversation-trends"
            csvData={data.conversationTrends}
            csvColumns={[
              { key: "date", label: "Date" },
              { key: "WHATSAPP", label: "WhatsApp" },
              { key: "WEBCHAT", label: "WebChat" },
              { key: "VOICE", label: "Voice" },
            ]}
          />
        </CardHeader>
        <CardContent>
          <div className="h-80">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={formattedTrends}
                ref={(chart) => {
                  if (chart) {
                    const svg = (chart as unknown as { container: HTMLDivElement }).container?.querySelector("svg");
                    if (svg) trendsChartRef.current = svg;
                  }
                }}
              >
                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                <XAxis
                  dataKey="dateLabel"
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 12 }}
                  tickLine={false}
                  axisLine={false}
                  allowDecimals={false}
                />
                <Tooltip
                  contentStyle={{
                    borderRadius: "8px",
                    border: "1px solid hsl(var(--border))",
                    background: "hsl(var(--card))",
                  }}
                />
                <Legend />
                <Area
                  type="monotone"
                  dataKey="WHATSAPP"
                  name="WhatsApp"
                  stackId="1"
                  stroke={CHANNEL_COLORS.WHATSAPP}
                  fill={CHANNEL_COLORS.WHATSAPP}
                  fillOpacity={0.4}
                />
                <Area
                  type="monotone"
                  dataKey="WEBCHAT"
                  name="WebChat"
                  stackId="1"
                  stroke={CHANNEL_COLORS.WEBCHAT}
                  fill={CHANNEL_COLORS.WEBCHAT}
                  fillOpacity={0.4}
                />
                <Area
                  type="monotone"
                  dataKey="VOICE"
                  name="Voice"
                  stackId="1"
                  stroke={CHANNEL_COLORS.VOICE}
                  fill={CHANNEL_COLORS.VOICE}
                  fillOpacity={0.4}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* ── Two-column: Hourly Distribution + Channel Distribution (Pie) ── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Conversations by Time of Day */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Conversations by Time of Day</CardTitle>
            <ChartExportMenu
              chartRef={hourlyChartRef}
              filename="conversations-by-hour"
              csvData={data.conversationsByHour}
              csvColumns={[
                { key: "label", label: "Hour" },
                { key: "count", label: "Count" },
              ]}
            />
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.conversationsByHour}
                  ref={(chart) => {
                    if (chart) {
                      const svg = (chart as unknown as { container: HTMLDivElement }).container?.querySelector("svg");
                      if (svg) hourlyChartRef.current = svg;
                    }
                  }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10 }}
                    tickLine={false}
                    axisLine={false}
                    interval={2}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                    }}
                  />
                  <Bar
                    dataKey="count"
                    name="Messages"
                    fill="#3B82F6"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Channel Distribution (Donut) */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Channel Distribution</CardTitle>
            <ChartExportMenu
              chartRef={pieChartRef}
              filename="channel-distribution"
              csvData={data.channelBreakdown}
              csvColumns={[
                { key: "channel", label: "Channel" },
                { key: "count", label: "Count" },
                { key: "percentage", label: "Percentage" },
              ]}
            />
          </CardHeader>
          <CardContent>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart
                  ref={(chart) => {
                    if (chart) {
                      const svg = (chart as unknown as { container: HTMLDivElement }).container?.querySelector("svg");
                      if (svg) pieChartRef.current = svg;
                    }
                  }}
                >
                  <Pie
                    data={data.channelBreakdown}
                    dataKey="count"
                    nameKey="channel"
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={4}
                    label={({ payload }: { payload?: { channel?: string; percentage?: number } }) =>
                      `${CHANNEL_LABELS[payload?.channel ?? ""] ?? payload?.channel ?? ""} ${payload?.percentage ?? 0}%`
                    }
                  >
                    {data.channelBreakdown.map((entry) => (
                      <Cell
                        key={entry.channel}
                        fill={CHANNEL_COLORS[entry.channel] ?? "#94a3b8"}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: "8px",
                      border: "1px solid hsl(var(--border))",
                      background: "hsl(var(--card))",
                    }}
                    formatter={(value: unknown, name: unknown) => [
                      String(value),
                      CHANNEL_LABELS[String(name)] ?? String(name),
                    ]}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Top 5 Recent Conversations ── */}
      <Card>
        <CardHeader>
          <CardTitle>Top 5 Recent Conversations</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 lg:grid-cols-3">
            {data.topConversations.map((group) => (
              <div key={group.channel}>
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: CHANNEL_COLORS[group.channel] }}
                  />
                  <h3 className="text-sm font-semibold">
                    {CHANNEL_LABELS[group.channel] ?? group.channel}
                  </h3>
                </div>
                {group.conversations.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No conversations.</p>
                ) : (
                  <div className="space-y-3">
                    {group.conversations.map((conv) => (
                      <div
                        key={conv.id}
                        className="rounded-lg border p-3 hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-medium truncate">
                            {conv.contactName}
                          </p>
                          <Badge
                            variant={
                              conv.status === "ACTIVE"
                                ? "default"
                                : conv.status === "CLOSED"
                                  ? "secondary"
                                  : "outline"
                            }
                            className="text-[10px] shrink-0"
                          >
                            {conv.status}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 truncate">
                          {conv.lastMessagePreview ?? "No messages yet"}
                        </p>
                        <div className="flex items-center justify-between mt-2">
                          <span className="text-[10px] text-muted-foreground">
                            Agent: {conv.agentName}
                          </span>
                          {conv.lastMessageAt && (
                            <span className="text-[10px] text-muted-foreground">
                              {format(new Date(conv.lastMessageAt), "MMM dd, HH:mm")}
                            </span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
