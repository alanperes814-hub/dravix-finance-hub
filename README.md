# Numa

Plataforma SaaS de gestão financeira pessoal.

## Módulos atuais
- Lançamentos financeiros (receitas e despesas)
- Diário financeiro
- Evolução, desafios e gamificação

## Stack
- React 19 + TanStack Start + TypeScript
- Supabase Auth + PostgreSQL + RLS
- Vercel para hospedagem

## Desenvolvimento

```bash
bun install
bun run dev
```

## Diretrizes
- Um único aplicativo e uma única identidade Numa.
- Dados financeiros sempre vinculados ao usuário autenticado.
- Não adicionar cobrança nesta fase. Stripe será integrada posteriormente.
- Não usar Kiwify.
- Toda mudança de banco deve ser versionada em migrations e testada.

Consulte [docs/NUMA_FOUNDATION.md](docs/NUMA_FOUNDATION.md) para a arquitetura e o plano de consolidação.
