import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { LogIn, LogOut, Clock, User, CheckCircle2, ShieldCheck } from "lucide-react";
import { StatusBadge } from "@/components/StatusBadge";
import { BottomSheet } from "@/components/BottomSheet";
import { toast } from "@/hooks/use-toast";

interface ChildSummary {
  id: number;
  firstName: string;
  lastName: string;
  classroomName: string;
}

interface AttendanceRecord {
  status: "not_here" | "checked_in" | "checked_out";
  checkInTime: string | null;
  checkOutTime: string | null;
  dropOffPerson: string | null;
  pickupPerson: string | null;
  pickupAuthorized: boolean | null;
}

interface StudentDetail {
  parents: { id: number; firstName: string; lastName: string; relationship: string }[];
  authorizedPickups: { id: number; name: string; relationship: string }[];
}

interface Props {
  child: ChildSummary;
}

function fmtTime(iso: string | null): string {
  if (!iso) return "";
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

export function CheckInCard({ child }: Props) {
  const qc = useQueryClient();
  const [dropOffOpen, setDropOffOpen] = useState(false);
  const [pickupOpen, setPickupOpen] = useState(false);
  const [dropOffPerson, setDropOffPerson] = useState("Isabella Martinez");
  const [selectedPickup, setSelectedPickup] = useState<string>("");
  const [customPickup, setCustomPickup] = useState("");
  const [pickupAuthorized, setPickupAuthorized] = useState(true);

  const { data: att, isLoading } = useQuery<AttendanceRecord>({
    queryKey: ["/api/attendance/student", child.id],
    queryFn: async () => {
      const res = await fetch(`/api/attendance/student/${child.id}`);
      return res.json();
    },
  });

  const { data: studentDetail } = useQuery<StudentDetail>({
    queryKey: ["/api/students", child.id],
    queryFn: async () => {
      const res = await fetch(`/api/students/${child.id}`);
      return res.json();
    },
  });

  const checkInMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/attendance/check-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: child.id, dropOffPerson }),
      });
      if (!res.ok) throw new Error("Check-in failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/attendance/student", child.id] });
      setDropOffOpen(false);
      toast({ title: `${child.firstName} checked in`, description: `Drop-off by ${dropOffPerson}` });
    },
    onError: () => {
      toast({ title: "Check-in failed", description: "Please try again.", variant: "destructive" });
    },
  });

  const checkOutMutation = useMutation({
    mutationFn: async () => {
      const name = selectedPickup === "__custom__" ? customPickup : selectedPickup;
      const res = await fetch("/api/attendance/check-out", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ studentId: child.id, pickupPerson: name, pickupAuthorized }),
      });
      if (!res.ok) throw new Error("Check-out failed");
      return res.json();
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/attendance/student", child.id] });
      setPickupOpen(false);
      const name = selectedPickup === "__custom__" ? customPickup : selectedPickup;
      toast({ title: `${child.firstName} checked out`, description: `Picked up by ${name}` });
    },
    onError: () => {
      toast({ title: "Check-out failed", description: "Please try again.", variant: "destructive" });
    },
  });

  const allPickupOptions: { name: string; relationship: string; isParent?: boolean }[] = [
    ...(studentDetail?.parents ?? []).map(p => ({
      name: `${p.firstName} ${p.lastName}`,
      relationship: p.relationship,
      isParent: true,
    })),
    ...(studentDetail?.authorizedPickups ?? []).map(p => ({
      name: p.name,
      relationship: p.relationship,
    })),
  ];

  const pickupName = selectedPickup === "__custom__" ? customPickup : selectedPickup;
  const canCheckOut = pickupName.trim().length > 0;

  if (isLoading) {
    return (
      <div className="bg-card border border-card-border rounded-2xl p-4 shadow-sm animate-pulse h-20" />
    );
  }

  const status = att?.status ?? "not_here";

  return (
    <>
      <div className="bg-card border border-card-border rounded-2xl p-4 shadow-sm">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-2">
              <StatusBadge status={status} />
              {status === "checked_in" && att?.checkInTime && (
                <span className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3" />
                  since {fmtTime(att.checkInTime)}
                </span>
              )}
            </div>

            {status === "not_here" && (
              <p className="text-xs text-muted-foreground">
                {child.firstName} hasn't arrived at {child.classroomName} yet today.
              </p>
            )}

            {status === "checked_in" && (
              <div className="space-y-0.5">
                {att?.dropOffPerson && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    <User className="w-3 h-3 shrink-0" />
                    Dropped off by <span className="text-foreground font-medium ml-1">{att.dropOffPerson}</span>
                  </p>
                )}
                <p className="text-xs text-muted-foreground">In {child.classroomName}</p>
              </div>
            )}

            {status === "checked_out" && (
              <div className="space-y-0.5">
                <p className="text-xs text-muted-foreground flex items-center gap-1">
                  <Clock className="w-3 h-3 shrink-0" />
                  {fmtTime(att?.checkInTime ?? null)} – {fmtTime(att?.checkOutTime ?? null)}
                </p>
                {att?.pickupPerson && (
                  <p className="text-xs text-muted-foreground flex items-center gap-1">
                    {att.pickupAuthorized ? (
                      <ShieldCheck className="w-3 h-3 text-secondary shrink-0" />
                    ) : (
                      <User className="w-3 h-3 shrink-0" />
                    )}
                    Picked up by <span className="text-foreground font-medium ml-1">{att.pickupPerson}</span>
                  </p>
                )}
              </div>
            )}
          </div>

          {status === "not_here" && (
            <button
              onClick={() => setDropOffOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-primary text-white text-sm font-semibold rounded-xl hover:bg-primary/90 transition-colors shrink-0"
            >
              <LogIn className="w-4 h-4" />
              Drop Off
            </button>
          )}

          {status === "checked_in" && (
            <button
              onClick={() => { setSelectedPickup(""); setCustomPickup(""); setPickupAuthorized(true); setPickupOpen(true); }}
              className="flex items-center gap-1.5 px-3 py-2 bg-secondary text-white text-sm font-semibold rounded-xl hover:bg-secondary/90 transition-colors shrink-0"
            >
              <LogOut className="w-4 h-4" />
              Pick Up
            </button>
          )}

          {status === "checked_out" && (
            <div className="flex items-center gap-1.5 px-3 py-2 bg-muted text-muted-foreground text-sm font-semibold rounded-xl shrink-0">
              <CheckCircle2 className="w-4 h-4" />
              Done
            </div>
          )}
        </div>
      </div>

      <BottomSheet
        open={dropOffOpen}
        onOpenChange={setDropOffOpen}
        title={`Drop Off — ${child.firstName}`}
        description="Confirm who is dropping off today"
      >
        <div className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Who is dropping off?
            </label>
            <input
              type="text"
              value={dropOffPerson}
              onChange={e => setDropOffPerson(e.target.value)}
              className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
              placeholder="Name"
            />
          </div>
          <button
            disabled={!dropOffPerson.trim() || checkInMutation.isPending}
            onClick={() => checkInMutation.mutate()}
            className="w-full py-3 bg-primary text-white font-semibold rounded-xl text-sm disabled:opacity-50 hover:bg-primary/90 transition-colors"
          >
            {checkInMutation.isPending ? "Checking in…" : `Confirm Drop-off`}
          </button>
        </div>
      </BottomSheet>

      <BottomSheet
        open={pickupOpen}
        onOpenChange={setPickupOpen}
        title={`Pick Up — ${child.firstName}`}
        description="Select who is picking up today"
      >
        <div className="space-y-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">
              Authorized People
            </label>
            <div className="space-y-2">
              {allPickupOptions.map((opt) => {
                const isSelected = selectedPickup === opt.name;
                return (
                  <button
                    key={opt.name}
                    onClick={() => { setSelectedPickup(opt.name); setPickupAuthorized(true); }}
                    className={[
                      "w-full flex items-center justify-between px-4 py-3 rounded-xl border text-left transition-all",
                      isSelected
                        ? "border-secondary bg-secondary/10"
                        : "border-border bg-card hover:border-secondary/40",
                    ].join(" ")}
                  >
                    <div>
                      <div className="text-sm font-semibold text-foreground">{opt.name}</div>
                      <div className="text-xs text-muted-foreground">{opt.relationship}</div>
                    </div>
                    {opt.isParent && (
                      <span className="text-xs bg-primary/10 text-primary font-medium px-2 py-0.5 rounded-full">
                        Parent
                      </span>
                    )}
                    {!opt.isParent && (
                      <span className="text-xs bg-secondary/10 text-secondary font-medium px-2 py-0.5 rounded-full">
                        Authorized
                      </span>
                    )}
                  </button>
                );
              })}

              <button
                onClick={() => { setSelectedPickup("__custom__"); setPickupAuthorized(false); }}
                className={[
                  "w-full flex items-center px-4 py-3 rounded-xl border text-left transition-all",
                  selectedPickup === "__custom__"
                    ? "border-primary bg-primary/5"
                    : "border-border bg-card hover:border-primary/40",
                ].join(" ")}
              >
                <span className="text-sm font-semibold text-foreground">Other person…</span>
              </button>
            </div>
          </div>

          {selectedPickup === "__custom__" && (
            <div className="space-y-3">
              <input
                type="text"
                value={customPickup}
                onChange={e => setCustomPickup(e.target.value)}
                autoFocus
                className="w-full px-4 py-3 rounded-xl border border-border bg-background text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
                placeholder="Full name"
              />
              <label className="flex items-center gap-3 cursor-pointer">
                <div
                  onClick={() => setPickupAuthorized(v => !v)}
                  className={[
                    "w-5 h-5 rounded border-2 flex items-center justify-center transition-colors",
                    pickupAuthorized ? "bg-secondary border-secondary" : "border-border bg-background",
                  ].join(" ")}
                >
                  {pickupAuthorized && (
                    <svg viewBox="0 0 12 10" className="w-3 h-3 text-white" fill="none" stroke="currentColor" strokeWidth="2">
                      <polyline points="1 5 4.5 8.5 11 1" />
                    </svg>
                  )}
                </div>
                <span className="text-sm text-foreground">This pickup is authorized</span>
              </label>
            </div>
          )}

          <button
            disabled={!canCheckOut || checkOutMutation.isPending}
            onClick={() => checkOutMutation.mutate()}
            className="w-full py-3 bg-secondary text-white font-semibold rounded-xl text-sm disabled:opacity-50 hover:bg-secondary/90 transition-colors"
          >
            {checkOutMutation.isPending ? "Checking out…" : `Confirm Pickup`}
          </button>
        </div>
      </BottomSheet>
    </>
  );
}
