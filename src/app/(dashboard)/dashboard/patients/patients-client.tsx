"use client";

import { useCallback, useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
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
  Plus,
  Trash2,
  Users,
  ChevronLeft,
  ChevronRight,
  SlidersHorizontal,
} from "lucide-react";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type Patient = {
  id: string;
  name: string;
  phone: string | null;
  email: string | null;
  uhid: string | null;
  age: number | null;
  gender: string | null;
  location: string | null;
  healthIssues: string[];
  createdAt: string;
};

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export function PatientsClient() {
  const [patients, setPatients] = useState<Patient[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize] = useState(50);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [addOpen, setAddOpen] = useState(false);
  const [addForm, setAddForm] = useState({
    name: "",
    phone: "",
    email: "",
    uhid: "",
    age: "",
    gender: "",
    location: "",
  });
  const [addLoading, setAddLoading] = useState(false);
  const [showFilters, setShowFilters] = useState(false);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(search);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Fetch patients
  const fetchPatients = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      params.set("page", String(page));
      params.set("pageSize", String(pageSize));
      if (debouncedSearch) params.set("search", debouncedSearch);

      const res = await fetch(`/api/crm/patients?${params.toString()}`);
      const json = await res.json();
      if (json.success) {
        setPatients(json.data.patients);
        setTotal(json.data.total);
      }
    } catch (err) {
      console.error("Failed to fetch patients:", err);
    } finally {
      setLoading(false);
    }
  }, [page, pageSize, debouncedSearch]);

  useEffect(() => {
    fetchPatients();
  }, [fetchPatients]);

  // Delete patient
  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this patient?")) return;
    try {
      const res = await fetch(`/api/crm/patients/${id}`, { method: "DELETE" });
      if (res.ok) fetchPatients();
    } catch (err) {
      console.error("Failed to delete patient:", err);
    }
  }

  // Add patient
  async function handleAdd() {
    if (!addForm.name.trim()) return;
    setAddLoading(true);
    try {
      const res = await fetch("/api/crm/patients", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: addForm.name,
          phone: addForm.phone || undefined,
          email: addForm.email || undefined,
          uhid: addForm.uhid || undefined,
          age: addForm.age ? parseInt(addForm.age, 10) : undefined,
          gender: addForm.gender || undefined,
          location: addForm.location || undefined,
        }),
      });
      if (res.ok) {
        setAddOpen(false);
        setAddForm({
          name: "",
          phone: "",
          email: "",
          uhid: "",
          age: "",
          gender: "",
          location: "",
        });
        fetchPatients();
      }
    } catch (err) {
      console.error("Failed to create patient:", err);
    } finally {
      setAddLoading(false);
    }
  }

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="border rounded-lg overflow-hidden bg-card">
      {/* Toolbar */}
      <div className="flex items-center gap-3 p-3 border-b">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
          <Input
            placeholder="Search name, phone, email, or UHID"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setShowFilters(!showFilters)}
        >
          <SlidersHorizontal className="size-4 mr-1" />
          Filters
        </Button>
        <div className="ml-auto">
          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger
              render={
                <Button size="sm">
                  <Plus className="size-4 mr-1" />
                  Add New
                </Button>
              }
            />
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle>Add New Patient</DialogTitle>
              </DialogHeader>
              <div className="grid gap-3 py-2">
                <div>
                  <label className="text-sm font-medium mb-1 block">
                    Name *
                  </label>
                  <Input
                    placeholder="Patient name"
                    value={addForm.name}
                    onChange={(e) =>
                      setAddForm((f) => ({ ...f, name: e.target.value }))
                    }
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Phone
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
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      UHID
                    </label>
                    <Input
                      placeholder="Unique Health ID"
                      value={addForm.uhid}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, uhid: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Age
                    </label>
                    <Input
                      type="number"
                      placeholder="Age"
                      value={addForm.age}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, age: e.target.value }))
                      }
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Gender
                    </label>
                    <Input
                      placeholder="Male / Female / Other"
                      value={addForm.gender}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, gender: e.target.value }))
                      }
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1 block">
                      Location
                    </label>
                    <Input
                      placeholder="City or area"
                      value={addForm.location}
                      onChange={(e) =>
                        setAddForm((f) => ({ ...f, location: e.target.value }))
                      }
                    />
                  </div>
                </div>
              </div>
              <DialogFooter>
                <Button
                  onClick={handleAdd}
                  disabled={!addForm.name.trim() || addLoading}
                >
                  {addLoading ? "Creating..." : "Create Patient"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Filters panel (collapsible) */}
      {showFilters && (
        <div className="flex items-center gap-3 px-4 py-2 border-b bg-muted/20 text-sm text-muted-foreground">
          <span>
            Showing {patients.length} of {total.toLocaleString()} patients
          </span>
        </div>
      )}

      {/* Table */}
      {loading ? (
        <div className="p-4 space-y-3">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex items-center gap-3">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-12" />
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-24" />
            </div>
          ))}
        </div>
      ) : patients.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-muted-foreground">
          <Users className="size-12 mb-3 opacity-40" />
          <p className="text-sm font-medium">No patients found</p>
          {debouncedSearch && (
            <p className="text-xs mt-1">
              Try adjusting your search criteria
            </p>
          )}
        </div>
      ) : (
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Patient</TableHead>
              <TableHead>Phone</TableHead>
              <TableHead>Age</TableHead>
              <TableHead>Gender</TableHead>
              <TableHead>Location</TableHead>
              <TableHead className="w-12" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {patients.map((patient) => (
              <TableRow key={patient.id}>
                <TableCell>
                  <div>
                    <p className="font-medium">{patient.name}</p>
                    {patient.uhid && (
                      <p className="text-xs text-muted-foreground">
                        UHID: {patient.uhid}
                      </p>
                    )}
                    {patient.email && (
                      <p className="text-xs text-muted-foreground">
                        {patient.email}
                      </p>
                    )}
                  </div>
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {patient.phone || "-"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {patient.age ?? "-"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {patient.gender || "-"}
                </TableCell>
                <TableCell className="text-muted-foreground">
                  {patient.location || "-"}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => handleDelete(patient.id)}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-4 py-3 border-t bg-muted/20">
          <span className="text-sm text-muted-foreground">
            Page {page} of {totalPages} ({total.toLocaleString()} patients)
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
  );
}
