import { Lock, Trophy } from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  PolarAngleAxis,
  PolarGrid,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { ACHIEVEMENTS, ATTRIBUTES, attrLevel, levelProgress, type PlayerState } from "@/lib/game";
import { brl } from "@/lib/finance";

type Props = {
  state: PlayerState;
  unlocked: Set<string>;
  byMonth: { mes: string; Gastos: number; Entradas: number }[];
};

export function ProgressPanel({ state, unlocked, byMonth }: Props) {
  const { level } = levelProgress(state.xp);
  const radar = ATTRIBUTES.map((a) => ({
    attr: a.name,
    valor: attrLevel(state[a.key]),
  }));

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-3">
        {[
          { label: "Nível atual", value: String(level) },
          { label: "XP total", value: `${state.xp}` },
          { label: "Melhor sequência", value: `${state.best_streak} dias` },
        ].map((c) => (
          <div key={c.label} className="system-window p-5">
            <p className="text-[10px] font-extrabold uppercase tracking-[0.3em] text-muted-foreground">
              {c.label}
            </p>
            <p className="mt-3 text-3xl font-extrabold text-system">{c.value}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="system-window p-6">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.4em] text-system">
            Evolução dos atributos
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radar} outerRadius="72%">
                <PolarGrid stroke="var(--border)" />
                <PolarAngleAxis
                  dataKey="attr"
                  tick={{ fill: "var(--muted-foreground)", fontSize: 11 }}
                />
                <Radar
                  dataKey="valor"
                  stroke="var(--chart-1)"
                  fill="var(--chart-1)"
                  fillOpacity={0.35}
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="system-window p-6">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.4em] text-system">
            Registro financeiro por mês
          </p>
          <div className="mt-4 h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={byMonth}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                <XAxis dataKey="mes" stroke="var(--muted-foreground)" fontSize={12} />
                <YAxis stroke="var(--muted-foreground)" fontSize={12} width={48} />
                <Tooltip
                  cursor={{ fill: "var(--accent)", opacity: 0.3 }}
                  contentStyle={{
                    background: "var(--popover)",
                    border: "1px solid var(--border)",
                    borderRadius: 12,
                    color: "var(--foreground)",
                  }}
                  formatter={(v: number) => brl(v)}
                />
                <Bar dataKey="Gastos" fill="var(--chart-1)" radius={[6, 6, 0, 0]} />
                <Bar dataKey="Entradas" fill="var(--chart-5)" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className="system-window p-6">
        <p className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.4em] text-system">
          <Trophy className="h-4 w-4" /> Conquistas
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {ACHIEVEMENTS.map((a) => {
            const has = unlocked.has(a.key);
            return (
              <div
                key={a.key}
                className={
                  "rounded-xl border p-4 transition-all " +
                  (has ? "border-primary/50 bg-primary/10" : "border-border bg-card/30 opacity-60")
                }
              >
                <div className="flex items-center gap-2">
                  {has ? (
                    <Trophy className="h-4 w-4 text-primary" />
                  ) : (
                    <Lock className="h-4 w-4 text-muted-foreground" />
                  )}
                  <p className="text-sm font-extrabold">{a.name}</p>
                </div>
                <p className="mt-1 text-xs font-medium text-muted-foreground">{a.desc}</p>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
