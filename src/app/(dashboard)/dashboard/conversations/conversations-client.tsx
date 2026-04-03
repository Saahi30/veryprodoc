"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { format, formatDistanceToNow } from "date-fns";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Search,
  Send,
  ChevronLeft,
  Trash2,
  Sparkles,
  MessageSquare,
  Phone,
  User,
  Clock,
  FileText,
  Megaphone,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ConversationListItem {
  id: string;
  contactId: string;
  contactName: string;
  contactPhone: string;
  contactAvatar: string | null;
  contactStatus: string;
  patientId: string | null;
  patientName: string | null;
  healthIssues: string[];
  channel: "WHATSAPP" | "WEBCHAT" | "VOICE";
  status: "ACTIVE" | "INACTIVE" | "CLOSED";
  sessionExpiresAt: string | null;
  lastMessagePreview: string | null;
  lastMessageAt: string | null;
  createdAt: string;
}

interface Message {
  id: string;
  conversationId: string;
  sender: "PATIENT" | "AGENT" | "BOT" | "SYSTEM";
  senderName: string | null;
  type: "TEXT" | "IMAGE" | "FILE" | "CARD" | "FORM" | "LOCATION" | "BUTTON";
  content: string | null;
  metadata: Record<string, unknown>;
  createdAt: string;
}

interface ConversationDetail {
  id: string;
  contactId: string;
  patientId: string | null;
  channel: "WHATSAPP" | "WEBCHAT" | "VOICE";
  status: "ACTIVE" | "INACTIVE" | "CLOSED";
  sessionExpiresAt: string | null;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  createdAt: string;
  contact: {
    id: string;
    name: string | null;
    phone: string;
    email: string | null;
    avatarUrl: string | null;
    status: string;
    tags: string[];
    createdAt: string;
  };
  patient: {
    id: string;
    name: string;
    uhid: string | null;
    age: number | null;
    gender: string | null;
    healthIssues: string[];
  } | null;
  messages: Message[];
  chatSummaries: { id: string; summary: string; createdAt: string }[];
}

interface ChatSummary {
  id: string;
  summary: string;
  createdAt: string;
  generatedBy: { id: string; name: string | null; email: string } | null;
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const channelColor: Record<string, string> = {
  WHATSAPP: "bg-green-500",
  WEBCHAT: "bg-blue-500",
  VOICE: "bg-purple-500",
};

const channelLabel: Record<string, string> = {
  WHATSAPP: "WhatsApp",
  WEBCHAT: "WebChat",
  VOICE: "Voice",
};

function avatarBg(name: string): string {
  const colors = [
    "bg-red-500",
    "bg-orange-500",
    "bg-amber-500",
    "bg-emerald-500",
    "bg-teal-500",
    "bg-cyan-500",
    "bg-blue-500",
    "bg-indigo-500",
    "bg-violet-500",
    "bg-pink-500",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

function relativeTime(dateStr: string | null): string {
  if (!dateStr) return "";
  try {
    return formatDistanceToNow(new Date(dateStr), { addSuffix: true });
  } catch {
    return "";
  }
}

function formatMessageTime(dateStr: string): string {
  try {
    return format(new Date(dateStr), "dd-MM-yyyy | HH:mm:ss");
  } catch {
    return dateStr;
  }
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ConversationsClient({ userRole }: { userRole: string }) {
  const [conversations, setConversations] = useState<ConversationListItem[]>(
    []
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<ConversationDetail | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [summary, setSummary] = useState<ChatSummary | null>(null);
  const [filter, setFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [search, setSearch] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const [generatingSummary, setGeneratingSummary] = useState(false);
  const [deletingConvo, setDeletingConvo] = useState(false);
  const [mobileView, setMobileView] = useState<"list" | "chat">("list");

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const searchTimeout = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ---- Fetch conversations list ----
  const fetchConversations = useCallback(
    async (currentFilter: string, currentSearch: string) => {
      setLoadingList(true);
      try {
        const params = new URLSearchParams();
        if (currentFilter !== "ALL") params.set("status", currentFilter);
        if (currentSearch.trim()) params.set("search", currentSearch.trim());
        const res = await fetch(
          `/api/crm/conversations?${params.toString()}`
        );
        const json = await res.json();
        if (json.success) {
          setConversations(json.data);
        }
      } catch (err) {
        console.error("Failed to fetch conversations", err);
      } finally {
        setLoadingList(false);
      }
    },
    []
  );

  useEffect(() => {
    fetchConversations(filter, search);
  }, [filter, fetchConversations]);

  // Debounced search
  useEffect(() => {
    if (searchTimeout.current) clearTimeout(searchTimeout.current);
    searchTimeout.current = setTimeout(() => {
      fetchConversations(filter, search);
    }, 300);
    return () => {
      if (searchTimeout.current) clearTimeout(searchTimeout.current);
    };
  }, [search, filter, fetchConversations]);

  // ---- Fetch conversation detail ----
  const fetchDetail = useCallback(async (id: string) => {
    setLoadingDetail(true);
    try {
      const [convRes, summaryRes] = await Promise.all([
        fetch(`/api/crm/conversations/${id}`),
        fetch(`/api/crm/conversations/${id}/summary`),
      ]);
      const convJson = await convRes.json();
      const summaryJson = await summaryRes.json();

      if (convJson.success) {
        setDetail(convJson.data);
        setMessages(convJson.data.messages || []);
      }
      if (summaryJson.success) {
        setSummary(summaryJson.data);
      }
    } catch (err) {
      console.error("Failed to fetch conversation detail", err);
    } finally {
      setLoadingDetail(false);
    }
  }, []);

  useEffect(() => {
    if (selectedId) {
      fetchDetail(selectedId);
    } else {
      setDetail(null);
      setMessages([]);
      setSummary(null);
    }
  }, [selectedId, fetchDetail]);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // ---- Send message ----
  const handleSendMessage = async () => {
    if (!messageInput.trim() || !selectedId || sendingMessage) return;
    setSendingMessage(true);
    try {
      const res = await fetch(
        `/api/crm/conversations/${selectedId}/messages`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ content: messageInput.trim() }),
        }
      );
      const json = await res.json();
      if (json.success) {
        setMessages((prev) => [...prev, json.data]);
        setMessageInput("");
        // Update conversation list preview
        setConversations((prev) =>
          prev.map((c) =>
            c.id === selectedId
              ? {
                  ...c,
                  lastMessagePreview:
                    messageInput.trim().length > 100
                      ? messageInput.trim().slice(0, 100) + "..."
                      : messageInput.trim(),
                  lastMessageAt: json.data.createdAt,
                }
              : c
          )
        );
      }
    } catch (err) {
      console.error("Failed to send message", err);
    } finally {
      setSendingMessage(false);
    }
  };

  // ---- Generate summary ----
  const handleGenerateSummary = async () => {
    if (!selectedId || generatingSummary) return;
    setGeneratingSummary(true);
    try {
      // Placeholder: generate a basic summary from messages
      const msgTexts = messages
        .filter((m) => m.content)
        .map((m) => `${m.sender}: ${m.content}`)
        .slice(-20);
      const summaryText =
        msgTexts.length > 0
          ? `Conversation summary: ${msgTexts.length} messages exchanged. Last topics discussed include: ${msgTexts.slice(-3).join("; ")}`
          : "No messages to summarize.";

      const res = await fetch(
        `/api/crm/conversations/${selectedId}/summary`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ summary: summaryText }),
        }
      );
      const json = await res.json();
      if (json.success) {
        setSummary(json.data);
      }
    } catch (err) {
      console.error("Failed to generate summary", err);
    } finally {
      setGeneratingSummary(false);
    }
  };

  // ---- Delete conversation ----
  const handleDelete = async () => {
    if (!selectedId || deletingConvo) return;
    if (!confirm("Are you sure you want to delete this conversation?")) return;
    setDeletingConvo(true);
    try {
      const res = await fetch(`/api/crm/conversations/${selectedId}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (json.success) {
        setConversations((prev) => prev.filter((c) => c.id !== selectedId));
        setSelectedId(null);
        setDetail(null);
        setMessages([]);
        setMobileView("list");
      }
    } catch (err) {
      console.error("Failed to delete conversation", err);
    } finally {
      setDeletingConvo(false);
    }
  };

  // ---- Select conversation ----
  const selectConversation = (id: string) => {
    setSelectedId(id);
    setMobileView("chat");
  };

  const selectedConvo = conversations.find((c) => c.id === selectedId);

  // ====================================================================
  // Render: Left Panel - Conversation List
  // ====================================================================
  const renderLeftPanel = () => (
    <div
      className={`w-full md:w-80 border-r h-full flex flex-col bg-background ${
        mobileView === "chat" ? "hidden md:flex" : "flex"
      }`}
    >
      {/* Filter */}
      <div className="p-3 border-b space-y-2">
        <select
          value={filter}
          onChange={(e) =>
            setFilter(e.target.value as "ALL" | "ACTIVE" | "INACTIVE")
          }
          className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
        >
          <option value="ALL">All Chats</option>
          <option value="ACTIVE">Active Chats</option>
          <option value="INACTIVE">Inactive Chats</option>
        </select>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search name or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-input bg-background pl-9 pr-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
          />
        </div>
      </div>

      {/* Conversation List */}
      <div className="flex-1 overflow-y-auto">
        {loadingList ? (
          <div className="p-4 space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-10 w-10 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-3 bg-muted rounded w-3/4" />
                  <div className="h-2 bg-muted rounded w-1/2" />
                </div>
              </div>
            ))}
          </div>
        ) : conversations.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            <MessageSquare className="h-10 w-10 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No conversations found</p>
          </div>
        ) : (
          conversations.map((conv) => (
            <button
              key={conv.id}
              onClick={() => selectConversation(conv.id)}
              className={`w-full text-left p-3 border-b hover:bg-muted/50 transition-colors ${
                selectedId === conv.id ? "bg-primary/10" : ""
              }`}
            >
              <div className="flex items-start gap-3">
                {/* Avatar */}
                <div
                  className={`h-10 w-10 rounded-full flex items-center justify-center text-white font-semibold text-sm shrink-0 ${avatarBg(conv.contactName)}`}
                >
                  {conv.contactName.charAt(0).toUpperCase()}
                </div>

                {/* Info */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm truncate">
                      {conv.contactName}
                    </span>
                    <span className="text-xs text-muted-foreground whitespace-nowrap">
                      {relativeTime(conv.lastMessageAt)}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-xs text-muted-foreground truncate flex-1">
                      {conv.lastMessagePreview || "No messages yet"}
                    </p>
                    {/* Channel dot */}
                    <span
                      className={`h-2 w-2 rounded-full shrink-0 ${channelColor[conv.channel] || "bg-gray-400"}`}
                      title={channelLabel[conv.channel]}
                    />
                  </div>
                </div>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );

  // ====================================================================
  // Render: Message bubble
  // ====================================================================
  const renderMessage = (msg: Message) => {
    const isOutgoing = msg.sender === "AGENT" || msg.sender === "BOT";
    const isSystem = msg.sender === "SYSTEM";

    // System messages
    if (isSystem) {
      return (
        <div key={msg.id} className="flex justify-center my-2">
          <div className="bg-muted rounded-full px-4 py-1 text-xs text-muted-foreground">
            {msg.content}
          </div>
        </div>
      );
    }

    // CARD type
    if (msg.type === "CARD") {
      const meta = msg.metadata as Record<string, unknown>;
      const title = (meta?.title as string) || "Card";
      const buttons = (meta?.buttons as string[]) || [];
      return (
        <div
          key={msg.id}
          className={`flex ${isOutgoing ? "justify-end" : "justify-start"} mb-3`}
        >
          <div className="max-w-[320px]">
            <Card className="overflow-hidden">
              <div className="p-3 border-b bg-muted/30">
                <p className="font-semibold text-sm">{title}</p>
              </div>
              <div className="p-3">
                <p className="text-sm">{msg.content}</p>
              </div>
              {buttons.length > 0 && (
                <div className="border-t p-2 flex flex-wrap gap-1">
                  {buttons.map((btn, i) => (
                    <span
                      key={i}
                      className="text-xs bg-primary/10 text-primary rounded px-2 py-1"
                    >
                      {btn}
                    </span>
                  ))}
                </div>
              )}
            </Card>
            <p className="text-[10px] text-muted-foreground mt-1 px-1">
              {formatMessageTime(msg.createdAt)}
            </p>
          </div>
        </div>
      );
    }

    // FORM type
    if (msg.type === "FORM") {
      const meta = msg.metadata as Record<string, unknown>;
      const fields = (meta?.fields as string[]) || [];
      const filled = (meta?.filled as boolean) || false;
      return (
        <div
          key={msg.id}
          className={`flex ${isOutgoing ? "justify-end" : "justify-start"} mb-3`}
        >
          <div className="max-w-[320px]">
            <Card className="overflow-hidden">
              <div className="p-3 border-b bg-muted/30 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                <p className="font-semibold text-sm">Form</p>
              </div>
              <div className="p-3 space-y-2">
                <p className="text-sm">{msg.content}</p>
                {fields.length > 0 && (
                  <div className="space-y-1">
                    {fields.map((field, i) => (
                      <div
                        key={i}
                        className="text-xs bg-muted rounded px-2 py-1"
                      >
                        {field}
                      </div>
                    ))}
                  </div>
                )}
              </div>
              {filled && (
                <div className="border-t p-2">
                  <span className="inline-flex items-center gap-1 text-xs bg-green-100 text-green-700 rounded-full px-2 py-0.5 font-medium">
                    Form filled and Sent
                  </span>
                </div>
              )}
            </Card>
            <p className="text-[10px] text-muted-foreground mt-1 px-1">
              {formatMessageTime(msg.createdAt)}
            </p>
          </div>
        </div>
      );
    }

    // BUTTON type
    if (msg.type === "BUTTON") {
      const meta = msg.metadata as Record<string, unknown>;
      const buttons = (meta?.buttons as string[]) || [];
      const selected = meta?.selected as string | undefined;
      return (
        <div
          key={msg.id}
          className={`flex ${isOutgoing ? "justify-end" : "justify-start"} mb-3`}
        >
          <div className="max-w-[320px]">
            <div
              className={`rounded-xl px-3 py-2 ${
                isOutgoing
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted"
              }`}
            >
              <p className="text-sm">{msg.content}</p>
            </div>
            {buttons.length > 0 && (
              <div className="flex flex-wrap gap-1 mt-1">
                {buttons.map((btn, i) => (
                  <span
                    key={i}
                    className={`text-xs rounded-full px-3 py-1 border cursor-default ${
                      selected === btn
                        ? "bg-green-100 text-green-700 border-green-300"
                        : "bg-background border-border text-foreground"
                    }`}
                  >
                    {btn}
                  </span>
                ))}
              </div>
            )}
            <p className="text-[10px] text-muted-foreground mt-1 px-1">
              {formatMessageTime(msg.createdAt)}
            </p>
          </div>
        </div>
      );
    }

    // Default TEXT / IMAGE / FILE / LOCATION
    return (
      <div
        key={msg.id}
        className={`flex ${isOutgoing ? "justify-end" : "justify-start"} mb-3`}
      >
        <div className="max-w-[70%]">
          <div
            className={`rounded-xl px-3 py-2 ${
              isOutgoing
                ? "bg-primary text-primary-foreground"
                : "bg-muted"
            }`}
          >
            <p className="text-sm whitespace-pre-wrap break-words">
              {msg.content}
            </p>
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 px-1">
            {formatMessageTime(msg.createdAt)}
          </p>
        </div>
      </div>
    );
  };

  // ====================================================================
  // Render: Center Panel - Chat
  // ====================================================================
  const renderCenterPanel = () => {
    if (!selectedId) {
      return (
        <div
          className={`flex-1 flex items-center justify-center bg-muted/20 ${
            mobileView === "list" ? "hidden md:flex" : "flex"
          }`}
        >
          <div className="text-center text-muted-foreground">
            <MessageSquare className="h-16 w-16 mx-auto mb-4 opacity-30" />
            <p className="text-lg font-medium">Select a conversation</p>
            <p className="text-sm">
              Choose a chat from the list to view messages
            </p>
          </div>
        </div>
      );
    }

    const isActive = selectedConvo?.status === "ACTIVE";

    return (
      <div
        className={`flex-1 flex flex-col min-w-0 ${
          mobileView === "list" ? "hidden md:flex" : "flex"
        }`}
      >
        {/* Header */}
        <div className="flex items-center gap-3 px-4 py-3 border-b bg-background shrink-0">
          {/* Mobile back button */}
          <button
            onClick={() => {
              setMobileView("list");
              setSelectedId(null);
            }}
            className="md:hidden p-1 hover:bg-muted rounded"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          {selectedConvo && (
            <>
              <div
                className={`h-9 w-9 rounded-full flex items-center justify-center text-white font-semibold text-sm ${avatarBg(selectedConvo.contactName)}`}
              >
                {selectedConvo.contactName.charAt(0).toUpperCase()}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-sm truncate">
                    {selectedConvo.contactName}
                  </span>
                  <span
                    className={`h-2 w-2 rounded-full ${channelColor[selectedConvo.channel]}`}
                    title={channelLabel[selectedConvo.channel]}
                  />
                  <Badge
                    variant={isActive ? "default" : "secondary"}
                    className="text-[10px] h-4"
                  >
                    {selectedConvo.status}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  {selectedConvo.contactPhone}
                </p>
              </div>
            </>
          )}
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4">
          {loadingDetail ? (
            <div className="space-y-4">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className={`flex ${i % 2 === 0 ? "justify-start" : "justify-end"}`}
                >
                  <div className="animate-pulse">
                    <div className="h-8 bg-muted rounded-xl w-48" />
                  </div>
                </div>
              ))}
            </div>
          ) : messages.length === 0 ? (
            <div className="text-center text-muted-foreground py-12">
              <p className="text-sm">No messages yet</p>
            </div>
          ) : (
            messages.map(renderMessage)
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Bottom bar */}
        <div className="border-t bg-background shrink-0">
          {isActive ? (
            <div className="flex items-center gap-2 p-3">
              <input
                type="text"
                placeholder="Type a message..."
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    handleSendMessage();
                  }
                }}
                className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus:outline-none focus:ring-2 focus:ring-ring"
              />
              <Button
                size="sm"
                onClick={handleSendMessage}
                disabled={!messageInput.trim() || sendingMessage}
              >
                <Send className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between p-3 bg-amber-50 dark:bg-amber-950/30">
              <p className="text-sm text-amber-700 dark:text-amber-400">
                Session is In-Active, Initiate a Campaign message?
              </p>
              <Button size="sm" variant="outline" className="shrink-0 gap-1">
                <Megaphone className="h-3 w-3" />
                Send Campaigns
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ====================================================================
  // Render: Right Panel - Details
  // ====================================================================
  const renderRightPanel = () => {
    if (!selectedId || !detail) return null;

    return (
      <div className="hidden md:flex w-80 border-l flex-col overflow-y-auto bg-background">
        <div className="p-4 space-y-6">
          {/* Contact Details */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Contact Details
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm">
                <User className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="font-medium">
                  {detail.contact.name || "Unknown"}
                </span>
              </div>
              {detail.contact.name && (
                <div className="flex items-center gap-2 text-sm">
                  <span className="text-muted-foreground ml-6">
                    Display Name: {detail.contact.name}
                  </span>
                </div>
              )}
              <div className="flex items-center gap-2 text-sm">
                <Phone className="h-4 w-4 text-muted-foreground shrink-0" />
                <span>{detail.contact.phone}</span>
              </div>
              {detail.contact.email && (
                <div className="text-sm ml-6 text-muted-foreground">
                  {detail.contact.email}
                </div>
              )}
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground shrink-0" />
                <span className="text-muted-foreground">
                  Created:{" "}
                  {format(new Date(detail.contact.createdAt), "dd MMM yyyy")}
                </span>
              </div>
              {detail.patient &&
                detail.patient.healthIssues.length > 0 && (
                  <div className="mt-2">
                    <p className="text-xs text-muted-foreground mb-1">
                      Health Issues
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {detail.patient.healthIssues.map((issue, i) => (
                        <Badge key={i} variant="secondary" className="text-xs">
                          {issue}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              {detail.contact.tags.length > 0 && (
                <div className="mt-2">
                  <p className="text-xs text-muted-foreground mb-1">Tags</p>
                  <div className="flex flex-wrap gap-1">
                    {detail.contact.tags.map((tag, i) => (
                      <Badge key={i} variant="outline" className="text-xs">
                        {tag}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active Sessions */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Active Sessions
            </h3>
            {detail.sessionExpiresAt ? (
              <div className="flex items-center gap-2 text-sm">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-sm">
                    Expires:{" "}
                    {format(
                      new Date(detail.sessionExpiresAt),
                      "dd MMM yyyy, HH:mm"
                    )}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {relativeTime(detail.sessionExpiresAt)}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No active session
              </p>
            )}
          </div>

          {/* Chat Summary */}
          <div>
            <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">
              Chat Summary
            </h3>
            {summary ? (
              <div className="bg-muted/50 rounded-lg p-3 text-sm">
                <p className="whitespace-pre-wrap">{summary.summary}</p>
                <p className="text-xs text-muted-foreground mt-2">
                  Generated{" "}
                  {format(new Date(summary.createdAt), "dd MMM yyyy, HH:mm")}
                  {summary.generatedBy?.name &&
                    ` by ${summary.generatedBy.name}`}
                </p>
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No summary available
              </p>
            )}
            <Button
              size="sm"
              variant="outline"
              className="mt-2 w-full gap-1"
              onClick={handleGenerateSummary}
              disabled={generatingSummary}
            >
              <Sparkles className="h-3 w-3" />
              {generatingSummary ? "Generating..." : "Generate Summary"}
            </Button>
          </div>

          {/* Delete button */}
          {userRole === "ADMIN" && (
            <div className="pt-4 border-t">
              <Button
                size="sm"
                variant="destructive"
                className="w-full gap-1"
                onClick={handleDelete}
                disabled={deletingConvo}
              >
                <Trash2 className="h-3 w-3" />
                {deletingConvo ? "Deleting..." : "Delete Conversation"}
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ====================================================================
  // Main layout
  // ====================================================================
  return (
    <div className="h-[calc(100vh-8rem)] flex rounded-lg border bg-background overflow-hidden">
      {renderLeftPanel()}
      {renderCenterPanel()}
      {renderRightPanel()}
    </div>
  );
}
