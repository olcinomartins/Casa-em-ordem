# Interface integral no padrão Télion

Escolha explícita do usuário: levar o aplicativo inteiro ao padrão do Télion. Executar e publicar após validação, preservando dados e funcionalidades. Aplicar superpowers:subagent-driven-development em unidades de interface independentes.

## Desenho aprovado e decisões
- Usar a linguagem visual Saibro & Calcário do ZIP: fotografia original de quadra como moldura, papel calcário, verde profundo, títulos Georgia, hierarquia editorial e navegação com ícones.
- Mesmo padrão para Finanças, Meu Dia, Agenda, Rotinas e Treinos. Sem migrar banco, autenticação, infraestrutura ou adicionar dependências.
- Calendário semanal e ação principal antes de indicadores e biblioteca. Cadastro aparece quando solicitado; configurações e importações em áreas secundárias.
- Trocar o grande painel de armazenamento por status compacto e configurações expansíveis; erros permanecem visíveis e recuperáveis.
- Manter classificação, importação, contas, filtros e registros financeiros existentes, alterando somente composição visual e navegação.

## Execução
- [x] Shell/tema global e componentes de calendário compartilhados (raiz).
- [x] Meu Dia e painel de armazenamento, com data selecionável e ações diretas.
- [x] Treinos e Rotinas: visão do dia, biblioteca/cadastro separados, execução em foco.
- [x] Agenda/Gepeto: calendário e tarefas na frente; formulários, importação e ponte em áreas secundárias.
- [x] Testes, build, revisão de compatibilidade e visualização sintética quando disponível.
- [ ] Commit, deploy no endereço atual e confirmação da versão publicada.

## Aceitação
Nenhum dado financeiro/pessoal removido ou convertido. As funções existentes continuam acessíveis. Navegação adequada em celular, controles com área de toque de44px, uma ação principal por contexto, contraste legível sobre superfícies claras. Datas America/Fortaleza. Sem exibir dados privados de teste no código público.

## Verificação e limites
- 158 testes aprovados em31arquivos; TypeScript e build de produção/PWA verificados. Nenhuma dependência adicionada ou migração de dados.
- Revisão independente corrigiu data de novos registros de cardio ao trocar o dia, foco/rolagem do editor da Agenda e conclusão rápida de rotinas fora de hoje (direcionada à tela de registro, sem inventar instante efetivo).
- Prévia sintética desktop exibida no Chrome por controle nativo; calendário, fotografia, superfícies e shell observados. Corrigidos contraste dos itens de navegação e configurações após inspeção.
- O usuário interrompeu Computer Use com Escape; não houve mais controle da janela. Verificação visual interativa completa e teste real em iPhone não foram concluídos. Dados reais e OneDrive não foram usados na prévia.
