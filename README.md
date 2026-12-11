# Casa em Ordem

Interface atualizada em 11/12/2026 para o padrão **Saibro & Calcário do Télion** em todos os módulos: calendário semanal, ações do dia em destaque, navegação com ícones e cadastros/bibliotecas em áreas secundárias. Finanças mantém seus dados e recursos; infraestrutura e contratos de armazenamento não mudaram. Assets visuais adaptados do ZIP fornecido pelo usuário.

## Gestão pessoal integrada

Atualização de 06/12/2026: [integração Télion, Agenda e Gepeto](docs/integracao-telion-agenda.md). Meu Dia agora abre o app; Agenda reúne tarefas por espaço/data e o módulo Treinos oferece os modelos revisáveis do Télion, tênis e mobilidade. A ponte opcional com Gepeto funciona por ferramentas de site em navegador compatível, com propostas aprovadas no app e alternativa de copiar/importar. Nenhuma API de IA paga foi habilitada.

Além de Finanças, a navegação agora oferece **Meu Dia**, **Cuidados** e **Treinos**. Consulte [a entrega e o roteiro de validação](docs/gestao-pessoal-entrega.md).

Os novos módulos usam as mesmas tecnologias do projeto, sem novos serviços pagos ou dependências: IndexedDB e um arquivo `CasaEmOrdem-Pessoal-v1.json` no OneDrive da conta Microsoft autenticada. A base financeira familiar continua separada. O arquivo pessoal é criado no primeiro cadastro, com as permissões Microsoft já utilizadas pelo aplicativo; não o compartilhe se quiser manter seus dados pessoais privados.

Cuidados inclui recorrência, registro por dia, anexos e histórico. Treinos inclui fichas, execução por série, descanso, progressão e cardio. O código do aplicativo de academia que será fornecido futuramente ainda não foi integrado.

PWA gratuita para planejamento e acompanhamento financeiro familiar. O código pode ficar público; os dados financeiros permanecem no navegador e, quando configurado, no OneDrive.

## Executar localmente

1. Instale Node.js 22.
2. Execute `npm install`.
3. Execute `npm run dev`.
4. Abra o endereço exibido pelo Vite.

Sem configuração Microsoft, a aplicação funciona localmente usando IndexedDB e exportação/restauração JSON.

## Configurar o OneDrive

1. No portal Microsoft Entra, crie um registro de aplicativo que aceite **contas Microsoft pessoais**.
2. Em **Autenticação**, adicione a plataforma **Aplicativo de página única (SPA)**.
3. Cadastre `http://localhost:5173/` e a URL final do GitHub Pages como URIs de redirecionamento.
4. Em permissões delegadas do Microsoft Graph, adicione `User.Read` e `Files.ReadWrite`.
5. Copie `.env.example` para `.env` e informe o Client ID e a URI local.
6. Para produção, configure `VITE_MS_CLIENT_ID` e `VITE_MS_REDIRECT_URI` como variáveis do workflow ou substitua durante o build. Client ID não é segredo.
7. No OneDrive, compartilhe a base familiar somente com as contas Microsoft da família, exigindo login. Remova links de **qualquer pessoa com o link** em **Gerenciar acesso**.
8. Configure `VITE_FAMILY_DRIVE_ID` e `VITE_FAMILY_ITEM_ID` no `.env` local e nas **Actions Variables** do repositório. Use os IDs do arquivo que já contém a base em uso, mesmo se seu nome tiver sido alterado; não selecione uma cópia antiga pelo nome. Todos os aparelhos usam esse mesmo arquivo, com token Microsoft e permissão individual.

Variáveis `VITE_*` são incorporadas ao JavaScript público. Colocar um link anônimo em um GitHub Secret não o protege se ele for usado no frontend. Os IDs configurados apenas localizam o arquivo; o acesso depende das permissões do OneDrive. Revogar o link antigo também bloqueia seu uso a partir do histórico do GitHub.

Extratos, faturas, relatórios em `outputs/` e arquivos temporários são ignorados pelo Git. Não use `git add -f` nesses arquivos. O deploy publica apenas `dist/`.

O salvamento usa `If-Match`/`eTag`: alterações concorrentes causam erro explícito, nunca sobrescrita silenciosa.

## Publicar gratuitamente

1. Crie um repositório público no GitHub e envie estes arquivos para a branch `main`.
2. Em **Settings → Pages**, selecione **GitHub Actions**.
3. O workflow em `.github/workflows/deploy.yml` executará testes, build e publicação.

## Importações e privacidade

- Formatos aceitos: CSV, XLS, XLSX e o XLSM histórico, além dos formatos de Inter, XP, BTG e Mercado Pago.
- No `Finanças_Casa.xlsm`, a aba `Extrato e cartão` é reconhecida e classificações compatíveis são preservadas.
- Arquivos são processados no navegador e não são enviados ao GitHub.
- Faça backup JSON antes de uma migração grande.
- Revise a prévia e as categorias sugeridas antes de confirmar.

## Verificação

- `npm test`: regras financeiras, parcelamento, aprendizado e saldo pessoal.
- `npm run build`: valida TypeScript e gera a PWA em `dist/`.
