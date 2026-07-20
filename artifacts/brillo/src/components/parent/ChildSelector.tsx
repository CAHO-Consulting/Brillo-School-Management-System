export function ChildSelector({ children, activeChildId, onSelect }: {
  children: { id: number; firstName: string; classroomName?: string | null }[];
  activeChildId: number | null;
  onSelect: (id: number) => void;
}) {
  return (
    <section>
      <div className="flex gap-2 flex-wrap">
        {children.map((child) => {
          const isActive = child.id === activeChildId;
          return (
            <button
              key={child.id}
              onClick={() => onSelect(child.id)}
              className={[
                "inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-semibold border transition-all",
                isActive
                  ? "bg-primary text-white border-primary shadow-sm"
                  : "bg-card text-foreground border-border hover:border-primary/50 hover:bg-primary/5",
              ].join(" ")}
            >
              <span
                className={[
                  "inline-flex items-center justify-center w-5 h-5 rounded-full text-[10px] font-bold",
                  isActive ? "bg-white/25 text-white" : "bg-primary/15 text-primary",
                ].join(" ")}
              >
                {child.firstName[0]}
              </span>
              {child.firstName}
              {child.classroomName && (
                <span className={["text-xs font-normal", isActive ? "text-white/75" : "text-muted-foreground"].join(" ")}>
                  {child.classroomName}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
