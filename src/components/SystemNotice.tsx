import { toast } from "sonner";

type Props = {
  kind?: "level" | "quest" | "achievement";
  title: string;
  lines: string[];
};

const KIND_LABEL: Record<string, string> = {
  level: "NÍVEL AUMENTADO",
  quest: "MISSÃO CONCLUÍDA",
  achievement: "CONQUISTA DESBLOQUEADA",
};

export function SystemNotice({ kind = "quest", title, lines }: Props) {
  return (
    <div className="system-window w-[320px] p-4">
      <p className="text-center text-[10px] font-extrabold uppercase tracking-[0.4em] text-primary">
        {KIND_LABEL[kind]}
      </p>
      <div className="my-3 h-px w-full bg-border" />
      <p className="text-center text-base font-extrabold tracking-tight">{title}</p>
      {lines.map((l) => (
        <p key={l} className="mt-1 text-center text-xs font-semibold text-muted-foreground">
          {l}
        </p>
      ))}
    </div>
  );
}

export function systemToast(kind: Props["kind"], title: string, lines: string[] = []) {
  toast.custom(() => <SystemNotice kind={kind ?? "quest"} title={title} lines={lines} />, {
    duration: 4200,
  });
}
