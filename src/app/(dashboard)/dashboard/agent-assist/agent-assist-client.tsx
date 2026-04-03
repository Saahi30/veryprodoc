"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Search,
  MessageSquare,
  Globe,
  User,
  Clock,
  FileText,
  Sparkles,
  Phone,
  Mail,
} from "lucide-react";

type ConversationItem = {
  id: string;
  contactName: string;
  contactPhone: string;
  contactAvatar: string | null;
  channel: string;
  status: string;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
};

type MessageItem = {
  id: string;
  sender: string;
  senderName: string | null;
  type: string;
  content: string | null;
  createdAt: string;
};

const CHANNEL_TABS = [
  { key: "WHATSAPP", label: "WhatsApp", icon: MessageSquare },
  { key: "WEBCHAT", label: "Web Bots", icon: Globe },
] as const;

export function AgentAssistClient() {
  const [activeChannel, setActiveChannel] = useState<string>("WHATSAPP");
  const [conversations, setConversations] = useState<ConversationItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [selectedConversation, setSelectedConversation] = useState<ConversationItem | null>(null);
  const [messages, setMessages] = useState<MessageItem[]>([]);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [summary, setSummary] = useState<string | null>(null);

  const fetchConversations = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());

      const res = await fetch(`/api/crm/conversations?${params}`);
      const json = await res.json();

      if (json.success) {
        const filtered = (json.data as ConversationItem[]).filter(
          (c) => c.channel === activeChannel
        );
        setConversations(filtered);
      }
    } catch (err) {
      console.error("Failed to fetch conversations:", err);
    } finally {
      setLoading(false);
    }
  }, [search, activeChannel]);

  useEffect(() => {
    fetchConversations();
    setSelectedConversation(null);
    setMessages([]);
    setSummary(null);
  }, [fetchConversations]);

  const fetchMessages = useCallback(async (conversationId: string) => {
    setMessagesLoading(true);
    try {
      const res = await fetch(`/api/crm/conversations/${conversationId}/messages`);
      const json = await res.json();
      if (json.success) {
        setMessages(json.data as MessageItem[]);
      }
    } catch (err) {
      console.error("Failed to fetch messages:", err);
    } finally {
      setMessagesLoading(false);
    }
  }, []);

  const handleSelectConversation = (conv: ConversationItem) => {
    setSelectedConversation(conv);
    setSummary(null);
    fetchMessages(conv.id);
  };

  const handleGenerateSummary = async () => {
    if (!selectedConversation) return;
    setGeneratingSummary(true);
    try {
      const res = await fetch(`/api/crm/conversations/${selectedConversation.id}/summary`, {
        method: "POST",
      });
      const json = await res.json();
      if (json.success) {
        setSummary(json.data?.summary || "No summary could be generated for this conversation.");
      } else {
        setSummary("Failed to generate summary. Please try again.");
      }
    } catch {
      setSummary("Failed to generate summary. Please try again.");
    } finally {
      setGeneratingSummary(false);
    }
  };

  const formatTime = (dateStr: string | null) => {
    if (!dateStr) return "";
    const d = new Date(dateStr);
    const now = new Date();
    const diffMs = now.getTime() - d.getTime();
    const diffMins = Math.floor(diffMs / 60000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h ago`;
    return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const getInitials = (name: string) => {
    return name
      .split(" ")
      .map((w) => w[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-foreground">Agent Assist</h1>
        <p className="text-sm text-muted-foreground mt-1">
          AI-powered assistance for managing conversations
        </p>
      </div>

      {/* Channel Tabs */}
      <div className="border-b border-input">
        <div className="flex gap-1">
          {CHANNEL_TABS.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => setActiveChannel(tab.key)}
                className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                  activeChannel === tab.key
                    ? "border-primary text-primary"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-muted"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main layout: 3 columns */}
      <div className="flex gap-4 h-[calc(100vh-260px)] min-h-[500px]">
        {/* Left: Chat list */}
        <div className="w-80 flex-shrink-0 rounded-lg border border-input bg-card flex flex-col overflow-hidden">
          <div className="p-3 border-b border-input">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search conversations..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full rounded-lg border border-input bg-background pl-10 pr-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
              />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <div className="flex items-center justify-center py-10">
                <div className="h-6 w-6 animate-spin rounded-full border-3 border-primary border-t-transparent" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-16 px-4">
                <div className="rounded-full bg-muted p-3 mb-3">
                  <MessageSquare className="h-6 w-6 text-muted-foreground" />
                </div>
                <p className="text-sm font-medium text-foreground">No chats</p>
                <p className="text-xs text-muted-foreground mt-1 text-center">
                  No {activeChannel === "WHATSAPP" ? "WhatsApp" : "Web Bot"} conversations found
                </p>
              </div>
            ) : (
              conversations.map((conv) => (
                <button
                  key={conv.id}
                  onClick={() => handleSelectConversation(conv)}
                  className={`w-full text-left p-3 border-b border-input hover:bg-muted/50 transition-colors ${
                    selectedConversation?.id === conv.id ? "bg-muted/70" : ""
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <span className="text-xs font-semibold text-primary">
                        {getInitials(conv.contactName)}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-medium text-foreground truncate">
                          {conv.contactName}
                        </span>
                        <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                          {formatTime(conv.lastMessageAt)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate mt-0.5">
                        {conv.lastMessagePreview || "No messages yet"}
                      </p>
                    </div>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>

        {/* Center: Conversation view */}
        <div className="flex-1 rounded-lg border border-input bg-card flex flex-col overflow-hidden">
          {!selectedConversation ? (
            <div className="flex-1 flex flex-col items-center justify-center px-4">
              <div className="rounded-full bg-muted p-4 mb-4">
                <MessageSquare className="h-8 w-8 text-muted-foreground" />
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-1">
                Select a conversation
              </h3>
              <p className="text-sm text-muted-foreground text-center">
                Choose a chat from the left panel to view the conversation
              </p>
            </div>
          ) : (
            <>
              {/* Chat header */}
              <div className="flex items-center gap-3 p-4 border-b border-input">
                <div className="h-10 w-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <span className="text-xs font-semibold text-primary">
                    {getInitials(selectedConversation.contactName)}
                  </span>
                </div>
                <div>
                  <p className="text-sm font-semibold text-foreground">
                    {selectedConversation.contactName}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {selectedConversation.contactPhone}
                  </p>
                </div>
                <span
                  className={`ml-auto inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                    selectedConversation.status === "ACTIVE"
                      ? "bg-green-50 text-green-700"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  {selectedConversation.status}
                </span>
              </div>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messagesLoading ? (
                  <div className="flex items-center justify-center py-10">
                    <div className="h-6 w-6 animate-spin rounded-full border-3 border-primary border-t-transparent" />
                  </div>
                ) : messages.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10">
                    <p className="text-sm text-muted-foreground">No messages in this conversation</p>
                  </div>
                ) : (
                  messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={`flex ${
                        msg.sender === "AGENT" || msg.sender === "BOT" ? "justify-end" : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[75%] rounded-lg px-3 py-2 ${
                          msg.sender === "AGENT" || msg.sender === "BOT"
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-foreground"
                        }`}
                      >
                        {msg.senderName && (
                          <p className="text-xs font-medium opacity-70 mb-0.5">{msg.senderName}</p>
                        )}
                        <p className="text-sm whitespace-pre-wrap">{msg.content || ""}</p>
                        <p className="text-[10px] opacity-60 mt-1">
                          {new Date(msg.createdAt).toLocaleTimeString("en-US", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </>
          )}
        </div>

        {/* Right: Details panel */}
        <div className="w-80 flex-shrink-0 rounded-lg border border-input bg-card flex flex-col overflow-hidden">
          {!selectedConversation ? (
            <div className="flex-1 flex items-center justify-center px-4">
              <p className="text-sm text-muted-foreground text-center">
                Select a conversation to view details
              </p>
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto">
              {/* Contact Details */}
              <div className="p-4 border-b border-input">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
                  <User className="h-4 w-4" />
                  Contact Details
                </h3>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-12 w-12 rounded-full bg-primary/10 flex items-center justify-center">
                      <span className="text-sm font-semibold text-primary">
                        {getInitials(selectedConversation.contactName)}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {selectedConversation.contactName}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {selectedConversation.channel === "WHATSAPP" ? "WhatsApp" : "Web"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Phone className="h-3.5 w-3.5" />
                    {selectedConversation.contactPhone}
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Mail className="h-3.5 w-3.5" />
                    Not available
                  </div>
                </div>
              </div>

              {/* Active Sessions */}
              <div className="p-4 border-b border-input">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
                  <Clock className="h-4 w-4" />
                  Active Sessions
                </h3>
                <div className="rounded-lg bg-muted/50 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-muted-foreground">Current Session</span>
                    <span
                      className={`inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium ${
                        selectedConversation.status === "ACTIVE"
                          ? "bg-green-50 text-green-700"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {selectedConversation.status}
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Channel: {selectedConversation.channel === "WHATSAPP" ? "WhatsApp" : "Web Chat"}
                  </p>
                  {selectedConversation.lastMessageAt && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Last activity: {formatTime(selectedConversation.lastMessageAt)}
                    </p>
                  )}
                </div>
              </div>

              {/* Chat Summary */}
              <div className="p-4">
                <h3 className="text-sm font-semibold text-foreground flex items-center gap-2 mb-3">
                  <FileText className="h-4 w-4" />
                  Chat Summary
                </h3>
                {summary ? (
                  <div className="rounded-lg bg-muted/50 p-3">
                    <p className="text-sm text-foreground whitespace-pre-wrap">{summary}</p>
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground mb-3">
                    Generate an AI-powered summary of this conversation.
                  </p>
                )}
                <button
                  onClick={handleGenerateSummary}
                  disabled={generatingSummary}
                  className="mt-3 w-full inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50 transition-colors"
                >
                  <Sparkles className="h-4 w-4" />
                  {generatingSummary ? "Generating..." : "Generate Summary"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
