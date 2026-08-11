export const CATEGORIES = [
  "Alimentação",
  "Moradia",
  "Transporte",
  "Saúde",
  "Educação",
  "Lazer",
  "Compras",
  "Assinaturas",
  "Investimentos",
  "Salário",
  "Outros",
];

export function brl(value: number) {
  return new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value || 0);
}

const MONTHS = [
  "jan",
  "fev",
  "mar",
  "abr",
  "mai",
  "jun",
  "jul",
  "ago",
  "set",
  "out",
  "nov",
  "dez",
];

export function monthKey(ym: string) {
  const parts = ym.split("-");
  const index = Number(parts[1]) - 1;
  return `${MONTHS[index] ?? ""}/${(parts[0] ?? "").slice(2)}`;
}
