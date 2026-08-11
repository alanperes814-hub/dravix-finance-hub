# Dravix Finance Hub

Crie um aplicativo web "Diário Financeiro" da Dravix, no mesmo estilo visual do app Numa e da área de membros que já construímos: fundo azul escuro/preto, gradiente azul claro para azul escuro, tipografia bold/chamativa (sem itálico, sem fonte fina), estética premium tipo Apple, sem dourado.

FUNCIONALIDADE (importante):
1. Sistema de conta: a pessoa se cadastra (nome, e-mail, senha) e faz login normalmente — use autenticação real (Supabase auth), não mock.
2. Depois de logada, toda vez que a pessoa abrir/entrar no Diário Financeiro (inclusive reabrindo o app depois de já estar logada), peça um PIN numérico de 4 dígitos como camada extra de segurança antes de mostrar os dados financeiros — como um "cadeado" de app bancário. Esse PIN é definido pela própria pessoa no primeiro acesso (tela de criar PIN de 4 dígitos com confirmação) e pedido novamente a cada nova sessão/entrada.
3. Dentro do Diário Financeiro, a pessoa deve poder:
   - Registrar entradas e gastos diários (valor, categoria, descrição, data)
   - Ver quanto gastou no dia, no mês e no ano
   - Ver um resumo/gráfico simples da evolução dos gastos por categoria e por mês
   - Editar e excluir lançamentos
4. Cada pessoa só vê os próprios dados (dados isolados por usuário).

Design: dashboard limpo, cards com números grandes e bold para os totais (dia/mês/ano), gráfico simples de barras ou linha para evolução, tela de login/cadastro e tela de PIN também no mesmo estilo visual dark blue premium.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/7541b186-fab2-4b15-a87f-4b3aa31eb89c).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
