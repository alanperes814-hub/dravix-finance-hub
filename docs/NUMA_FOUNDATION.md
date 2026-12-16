# Numa — arquitetura e consolidação

## Decisão de produto
Numa é o único produto. A experiência pública não usa a marca Dravix. Projetos antigos são fontes de código e conteúdo, não produtos separados.

## Base escolhida
`dravix-finance-hub` é a base inicial por usar React 19, TanStack Start, TypeScript, Supabase Auth e PostgreSQL, além de conter lançamentos, diário e gamificação. `Numa-dravix` tem interface visual aproveitável, mas usa localStorage como armazenamento principal e não é backend SaaS. `dravix-member-portal` contém conteúdo educacional e recursos a migrar como módulos após auditoria.

## Stack-alvo
- Frontend e rotas de servidor: React + TanStack Start + TypeScript.
- Hospedagem: Vercel.
- Identidade: Supabase Auth.
- Dados: Supabase PostgreSQL.
- Arquivos: Supabase Storage com políticas por usuário.
- Acesso: RLS em tabelas expostas e autorização também no servidor.
- Pagamentos: Stripe em fase futura; sem checkout ou cobrança agora.

## Módulos
1. Numa Core: identidade, perfil, preferências e permissões.
2. Finanças: lançamentos, categorias, contas, orçamento, metas e relatórios.
3. Diário: registros e reflexões.
4. Educação: e-books e conteúdos existentes no portal.
5. Desafios: progresso, XP e conquistas.
6. Numa IA: integração futura, limitada aos dados do próprio usuário.
7. Administração: ferramentas administrativas protegidas no servidor.

## Banco existente
As migrations atuais definem `profiles`, `entries`, `player_state`, `quest_log`, `journal` e `achievements`. As tabelas de usuário possuem RLS e políticas de propriedade. Há migrations posteriores que recriam tabelas de evolução com `IF NOT EXISTS`; revisar histórico e schema real antes de novas alterações.

## Segurança a revisar
- A verificação de compra Kiwify foi desativada neste branch. O Numa permite acesso autenticado ao Free durante o desenvolvimento.
- Remover a necessidade de o frontend ler `profiles.pin_hash`; usar operação booleana segura.
- Revisar funções `SECURITY DEFINER`, privilégios EXECUTE e `search_path`.
- Adicionar limitação de tentativas ao PIN.
- Auditar tabelas, views, funções, buckets e políticas RLS.
- Nunca expor service-role/secret keys no navegador.
- Testar isolamento: usuário A não pode ler, alterar ou excluir dados do usuário B.
- Implementar exportação e exclusão de dados conforme LGPD.

## Planos futuros
Free, Pro e Premium, cada um com ciclo mensal e anual. Criar catálogo de planos e permissões após aprovação das regras. Não definir preços nem ativar cobranças agora.

## Sequência
1. Validar Supabase, migrations e schema real.
2. Consolidar autenticação e perfil.
3. Corrigir PIN e reforçar RLS.
4. Integrar módulos financeiros e diário.
5. Integrar educação e desafios.
6. Implementar administração e observabilidade.
7. Testar build, segurança, isolamento, recuperação e backups.
8. Integrar Stripe em fase separada.

## Regras
Não apagar repositórios ou dados antigos. Não aplicar migrations destrutivas sem autorização. Desenvolver em branch/preview; promover para produção após testes e aprovação.
