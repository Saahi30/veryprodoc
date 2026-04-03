"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Search,
  Trash2,
  Download,
  Plus,
  Users,
  Ban,
  UserX,
  ChevronLeft,
  ChevronRight,
  List,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Contact = {
  id: string;
  name: string | null;
  phone: string;
  email: string | null;
  tags: string[];
  lists: string[];
  status: "ACTIVE" | "UNSUBSCRIBED" | "BLOCKED";
  avatarUrl: string | null;
  createdAt: string;
};

type ListItem = {
  label: string;
  value: string | null;
  count: number;
  icon: React.ReactNode;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const AVATAR_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-violet-500",
  "bg-amber-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-pink-500",
  "bg-indigo-500",
  "bg-teal-500",
  "bg-orange-500",
];

function getColorForName(name: string): string {
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

function getInitials(name: string | null, phone: string): string {
  if (name && name.trim()) {
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase();
    return parts[0].substring(0, 2).toUpperCase();
  }
  return phone.slice(-2);
}

function formatNumber(n: number): string {
  if (n >= 1000) return n.toLocaleString();
  return String(n);
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function ContactsClient() {
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<string | null>(null);
  const [activeStatus, setActiveStatus] = useState<string | null>(null);
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [allLists, setAllLists] = useState<string[]>([]);
  const [statusCounts, setStatusCounts] = useState({
    total: 0,
    unsubscribed: 0,
    blocked: 0,
  });
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    phone: "",
    email: "",
  });
  const [addLoading, setAddLoading] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch contacts
  const fetchContacts = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (activeStatus) params.set("status", activeStatus);
      if (activeFilter) params.set("list", activeFilter);

      const res = await fetch(`/api/crm/contacts?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setContacts(json.data.contacts);
        setTotal(json.data.total);
      }
    } catch (err) {
      console.error("Failed to fetch contacts:", err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch, activeStatus, activeFilter]);

  useEffect(() => {
    fetchContacts();
  }, [fetchContacts]);

  // Fetch all contacts once to extract lists and status counts
  useEffect(() => {
    async function fetchMeta() {
      try {
        const res = await fetch("/api/crm/contacts?pageSize=100&page=1");
        const json = await res.json();
        if (json.success) {
          const all: Contact[] = json.data.contacts;
          const listSet = new Set<string>();
          let unsubscribed = 0;
          let blocked = 0;
          all.forEach((c) => {
            c.lists.forEach((l) => listSet.add(l));
            if (c.status === "UNSUBSCRIBED") unsubscribed++;
            if (c.status === "BLOCKED") blocked++;
          });
          setAllLists(Array.from(listSet).sort());
          setStatusCounts({
            total: json.data.total,
            unsubscribed,
            blocked,
          });
        }
      } catch {
        // ignore
      }
    }
    fetchMeta();
  }, []);

  // List counts (computed from allLists and contacts metadata)
  const listItems: ListItem[] = useMemo(() => {
    const base: ListItem[] = [
      {
        label: "All Contacts",
        value: null,
        count: statusCounts.total,
        icon: <Users className="size-4" />,
      },
      {
        label: "Unsubscribed",
        value: "__UNSUBSCRIBED__",
        count: statusCounts.unsubscribed,
        icon: <UserX className="size-4" />,
      },
      {
        label: "Blocked",
        value: "__BLOCKED__",
        count: statusCounts.blocked,
        icon: <Ban className="size-4" />,
      },
    ];
    const custom: ListItem[] = allLists.map((l) => ({
      label: l,
      value: l,
      count: 0,
      icon: <List className="size-4" />,
    }));
    return [...base, ...custom];
  }, [allLists, statusCounts]);

  function handleFilterClick(item: ListItem) {
    if (item.value === null) {
      setActiveFilter(null);
      setActiveStatus(null);
    } else if (item.value === "__UNSUBSCRIBED__") {
      setActiveFilter(null);
      setActiveStatus("UNSUBSCRIBED");
    } else if (item.value === "__BLOCKED__") {
      setActiveFilter(null);
      setActiveStatus("BLOCKED");
    } else {
      setActiveStatus(null);
      setActiveFilter(item.value);
    }
    setPage(1);
    setSelected(new Set());
  }

  function isFilterActive(item: ListItem): boolean {
    if (item.value === null) return !activeFilter && !activeStatus;
    if (item.value === "__UNSUBSCRIBED__") return activeStatus === "UNSUBSCRIBED";
    if (item.value === "__BLOCKED__") return activeStatus === "BLOCKED";
    return activeFilter === item.value;
  }

  // Selection
  const allSelected =
    contacts.length > 0 && contacts.every((c) => selected.has(c.id));

  function toggleSelectAll() {
    if (allSelected) {
      setSelected(new Set());
    } else {
      setSelected(new Set(contacts.map((c) => c.id)));
    }
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // Delete contact
  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this contact?")) return;
    try {
      const res = await fetch(`/api/crm/contacts/${id}`, { method: "DELETE" });
      if (res.ok) {
        fetchContacts();
        setSelected((prev) => {
          const next = new Set(prev);
          next.delete(id);
          return next;
        });
      }
    } catch (err) {
      console.error("Failed to delete contact:", err);
    }
  }

  // Export CSV
  function handleExport() {
    const rows = contacts.filter(
      (c) => selected.size === 0 || selected.has(c.id)
    );
    const header = "Name,Phone,Email,Status,Tags,Lists\n";
    const csv = rows
      .map(
        (c) =>
          `"${c.name || ""}","${c.phone}","${c.email || ""}","${c.status}","${c.tags.join("; ")}","${c.lists.join("; ")}"`
      )
      .join("\n");
    const blob = new Blob([header + csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "contacts.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  // Add contact
  async function handleAdd() {
    if (!addForm.phone.trim()) return;
    setAddLoading(true);
    try {
      const res = await fetch("/api/crm/contacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addForm.name || undefined,
          phone: addForm.phone,
          email: addForm.email || undefined,
        }),
      });
      if (res.ok) {
        setAddOpen(false);
        setAddForm({ name: "", phone: "", email: "" });
        fetchContacts();
      }
    } catch (err) {
      console.error("Failed to create contact:", err);
    } finally {
      setAddLoading(false);
    }
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="flex flex-1 min-h-0 border rounded-lg overflow-hidden bg-card">
      {/* Sidebar */}
      <aside className="w-60 border-r flex flex-col overflow-y-auto shrink-0">
        <div className="p-3 border-b">
          <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">
            Lists
          </h2>
        </div>
        <nav className="flex-1 py-1">
          {listItems.map((item) => (
            <button
              key={item.value ?? "__all__"}
              onClick={() => handleFilterClick(item)}
              className={`flex items-center gap-2 w-full px-3 py-2 text-sm text-left transition-colors hover:bg-muted/50 ${
                isFilterActive(item)
                  ? "bg-muted font-medium text-foreground"
                  : "text-muted-foreground"
              }`}
            >
              {item.icon}
              <span className="flex-1 truncate">{item.label}</span>
              {item.count > 0 && (
                <span className="text-xs tabular-nums text-muted-foreground">
                  {formatNumber(item.count)}
                </span>
              )}
            </button>
          ))}
        </nav>
      </aside>

      {/* Main content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Toolbar */}
        <div className="flex items-center gap-3 p-3 border-b">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Phone, Name, or Tags"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <span className="text-sm text-muted-foreground whitespace-nowrap">
            {formatNumber(total)} total contacts
          </span>
          <div className="flex items-center gap-1.5 ml-auto">
            <Button variant="outline" size="sm" onClick={handleExport}>
              <Download className="size-4 mr-1" />
              Export
            </Button>
            <Dialog open={addOpen} onOpenChange={setAddOpen}>
              <DialogTrigger
                render={
                  <Button size="sm">
                    <Plus className="size-4 mr-1" />
                    Add Contact
                  </Button>
                }
              />
              <DialogContent className="sm:max-w-md">
                <DialogHeader>
                  <DialogTitle>Add New Contact</DialogTitle>
                </DialogHeader>
                <div className="grid gap-3 py-2">
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Phone *
                    </label>
                    <Input
                      placeholder="+91 98765 43210"
                      value={addForm.phone}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, phone: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Name
                    </label>
                    <Input
                      placeholder="Contact name"
                      value={addForm.name}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, name: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Email
                    </label>
                    <Input
                      placeholder="email@example.com"
                      value={addForm.email}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, email: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <DialogFooter>
                  <Button
                    onClick={handleAdd}
                    disabled={!addForm.phone.trim() || addLoading}
                  >
                    {addLoading ? "Creating..." : "Create Contact"}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>

        {/* Contact list */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-4 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <Skeleton className="size-10 rounded-full" />
                  <div className="flex-1 space-y-1.5">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              ))}
            </div>
          ) : contacts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-muted-foreground py-12">
              <Users className="size-12 mb-3 opacity-40" />
              <p className="text-sm">No contacts found</p>
              {debouncedSearch && (
                <p className="text-xs mt-1">
                  Try adjusting your search or filters
                </p>
              )}
            </div>
          ) : (
            <div>
              {/* Select all header */}
              <div className="flex items-center gap-2 px-4 py-2 border-b bg-muted/30 text-sm text-muted-foreground">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleSelectAll}
                  className="size-4 rounded border-input accent-primary"
                />
                <span>
                  {selected.size > 0
                    ? `${selected.size} selected`
                    : "Select all"}
                </span>
              </div>

              {contacts.map((contact) => {
                const displayName = contact.name || contact.phone;
                const initials = getInitials(contact.name, contact.phone);
                const color = getColorForName(displayName);

                return (
                  <div
                    key={contact.id}
                    className={`flex items-center gap-3 px-4 py-3 border-b transition-colors hover:bg-muted/30 ${
                      selected.has(contact.id) ? "bg-muted/40" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selected.has(contact.id)}
                      onChange={() => toggleSelect(contact.id)}
                      className="size-4 rounded border-input accent-primary shrink-0"
                    />
                    <div
                      className={`size-10 rounded-full ${color} flex items-center justify-center text-white text-sm font-medium shrink-0`}
                    >
                      {initials}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">
                          {displayName}
                        </span>
                        {contact.status !== "ACTIVE" && (
                          <Badge
                            variant={
                              contact.status === "BLOCKED"
                                ? "destructive"
                                : "secondary"
                            }
                          >
                            {contact.status.toLowerCase()}
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {contact.phone}
                        {contact.email ? ` / ${contact.email}` : ""}
                      </p>
                      {contact.tags.length > 0 && (
                        <div className="flex items-center gap-1 mt-1 flex-wrap">
                          {contact.tags.slice(0, 3).map((tag) => (
                            <Badge
                              key={tag}
                              variant="outline"
                              className="text-[10px] h-4 px-1.5"
                            >
                              {tag}
                            </Badge>
                          ))}
                          {contact.tags.length > 3 && (
                            <span className="text-[10px] text-muted-foreground">
                              +{contact.tags.length - 3}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => handleDelete(contact.id)}
                      className="shrink-0 text-muted-foreground hover:text-destructive"
                    >
                      <Trash2 className="size-4" />
                    </Button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20">
            <span className="text-sm text-muted-foreground">
              Page {page} of {totalPages}
            </span>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page <= 1}
              >
                <ChevronLeft className="size-4" />
              </Button>
              <Button
                variant="outline"
                size="icon-sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page >= totalPages}
              >
                <ChevronRight className="size-4" />
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
