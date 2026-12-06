# Integração Télion, Agenda e Gepeto

Entrega local de 06/12/2026. Não foi feita publicação, migração de hospedagem ou alteração de arquivos reais do OneDrive durante o desenvolvimento.

## Decisão de infraestrutura

Recomendação: manter este app como fonte única dos dados e usar Gepeto como assistente do planejamento. A infraestrutura atual já oferece React/Vite, PWA, autenticação Microsoft, IndexedDB e OneDrive, sem necessidade de novo banco, dependências ou serviços pagos.

| Caminho | Ganho | Custo ou limite | Recomendação |
| --- | --- | --- | --- |
| App atual + OneDrive + ferramentas de site | Uma interface para finanças, tarefas, rotinas e treinos; reaproveita contas, dados e publicação existentes | Assistente direto depende da aba aberta em navegador compatível; sem execução autônoma com app fechado | Usar agora |
| Migrar tudo para ChatGPT Sites | Hospedagem privada, backend e possibilidade de MCP conectado ao ChatGPT | Exige migração de dados/autenticação, revisão de acesso e limites de uso; não há garantia de hospedagem ilimitada gratuita | Reavaliar se houver necessidade comprovada de automações em servidor |
| Separar agenda, tarefas e treino em novos apps | Pode oferecer recursos prontos | Mais lugares para revisar, manter e sincronizar; contraria o objetivo de uso integrado | Evitar nesta etapa |

Documentação oficial consultada em 06/12/2026: [Sites](https://learn.chatgpt.com/docs/sites), [ferramentas de site / WebMCP](https://learn.chatgpt.com/docs/webmcp), [preços](https://learn.chatgpt.com/docs/pricing) e [faturamento ChatGPT/API](https://help.openai.com/en/articles/9039756-managing-billing-for-chatgpt-and-the-api-platform). A página de preços informa hospedagem Sites gratuita até 31/01/2027, com cobrança prevista de excedentes às franquias a partir de 01/02/2027 para Plus/Pro/Business. Não foi verificada a franquia particular desta conta. API tem faturamento separado, mesmo quando há benefícios/créditos elegíveis. Nenhuma chave de API ou serviço de IA foi habilitado aqui.

## O que havia no ZIP e como foi aproveitado

`Telion_Modelo_Compartilhavel.zip` contém um projeto Next/React 19, Vinext/Cloudflare, Drizzle/D1 e R2. Inclui fichas A–E, mobilidade, calendário específico de força/tênis, registros, evolução, coaches por IA, análise de vídeo, recuperação e Oura. Não é um módulo diretamente compatível com React 18/Vite e OneDrive.

Foram lidos os arquivos necessários como fonte. Scripts de instalação, instruções do LEIA-ME, identidade de hospedagem e migrações do ZIP não foram executados nem importados para o projeto.

Integrados no módulo Treinos existente:

- Catálogo das cinco fichas A–E, com exercícios, séries, alvos textuais, equipamentos e observações originais, com atribuição à fonte.
- Prévia no editor antes de salvar; identificação estável evita duplicação e mantém comparação por exercício.
- Faixas como `5–6`, execução por lado e duração em segundos permanecem como texto planejado; não foram transformadas em repetições reais inventadas. Séries por repetição registram quantidade/carga; exercícios por tempo registram segundos efetivos, sem somá-los ao volume em kg·rep.
- Dias não vêm preenchidos com a agenda do amigo; cargas e descanso começam em zero para revisão. As observações continuam identificadas como pertencentes ao exemplo original.
- Três rotinas de mobilidade com checklist e registros de duração/esforço/notas, além de registros de tênis com tipo e foco. Tudo no snapshot pessoal existente.
- Histórico de força, progressão, sessão parcial e cardio continuam disponíveis.

Não conectados: Coach por API, vídeo, Oura e regras automáticas de recuperação/distribuição semanal específicas do amigo. Essas funções exigem adaptação, configuração ou serviços adicionais; não foram apresentadas como ativas nem como prescrição personalizada.

## Agenda e lista de teste

Meu Dia passa a ser a abertura do app. Agenda tem cadastro, edição, arquivamento/exclusão com confirmação, data planejada, horário inicial/final, prazo independente, prazo incerto, prioridade, dono como etiqueta, projeto, notas e dependências. Espaços Pessoal e casa, TERUM e Projeto da Mari são divisões organizacionais dentro da mesma conta pessoal; não são permissões de compartilhamento com outras pessoas.

Inclui calendário mensal, lista sem data/atrasadas, revisão diária/próximos sete dias e recorrência semanal ou por intervalo em dias. Conclusão de recorrência é registrada por data. Dependências bloqueiam conclusão prematura. Alterar programação mantém as datas de conclusão, mas ainda não há histórico completo de revisões das séries da Agenda equivalente ao de Rotinas pessoais.

A lista anexada foi convertida em `outputs/agenda-teste-2026-12-07.json`: **64 tarefas**, sendo 41 TERUM, 18 pessoais e 5 do projeto da Mari. Há 29 itens explicitamente programados para 07/12/2026, uma dependência identificada e um prazo aproximado preservado como texto. Itens sem data clara ficam sem data. Recorrências mencionadas no texto permanecem como propostas para revisão, sem agendamento automático. Os 64 títulos foram confrontados com todos os itens originais, sem perda de texto.

O arquivo foi mantido em diretório ignorado pelo Git; a lista de trabalho/saúde não está embutida no código, exemplos públicos ou bundle. Ela está pronta para importação na conta escolhida, **ainda não gravada na base real**.

Para testar:

1. Execute `npm run dev` e entre na conta Microsoft autorizada.
2. Abra Agenda → Importar lista ou JSON com revisão.
3. Selecione `outputs/agenda-teste-2026-12-07.json` e clique Preparar prévia.
4. Revise datas, prazos, etiquetas, dependências e sugestões de recorrência; confirme a importação.
5. Selecione 07/12/2026 no calendário. Reimportar o mesmo arquivo não deve duplicar tarefas.
6. Teste prioridade, alteração de data, conclusão e reabertura. Atualize o app e confira persistência.
7. Configure o compromisso semanal ou corte periódico somente após revisar a proposta trazida no texto.

Exportações JSON incluem as dependências necessárias para reimportar. ICS inclui apenas itens com programação e oferece fuso America/Fortaleza, recorrência e identificadores estáveis. Importar o ICS num calendário externo é ação manual, não sincronização bidirecional. Não foram criados compromissos no Outlook ou no Google Calendar.

## Gepeto

Em Agenda → Planejar com o Gepeto:

- Escolha o espaço que poderá ser consultado.
- Em navegador ChatGPT compatível com `document.modelContext.registerTool`, ative explicitamente as ferramentas desta aba.
- `casa_consultar_tarefas` retorna somente as tarefas do espaço selecionado, sem finanças, cuidados, esportes ou dados de outros espaços.
- `casa_propor_plano_do_dia` recebe uma proposta de data/horários para tarefas avulsas existentes. Exibe prévia e não salva automaticamente. Só Aplicar proposta revisada altera o app; alterações concorrentes invalidam a prévia.
- Sem suporte no navegador, use Ver contexto/Copiar contexto, converse com Gepeto e cole a proposta JSON para revisar. A cópia é explícita; não existe chamada de API escondida.
- Desativar ou sair da tela revoga a execução dos handlers registrados, mesmo que o navegador não ofereça remoção das ferramentas.

Isso é uma ponte opcional na aba aberta, não um agente em segundo plano ou conexão já autenticada com todas as contas do usuário. Não há sincronização automática com Notion/WhatsApp, envio de mensagens, compras, acionamento de assinaturas ou execução das tarefas descritas no anexo. Usar o planejamento requer a disponibilidade e os limites normais do ambiente ChatGPT do usuário.

## Arquivos e persistência

Novos: `taskDomain.ts`, `taskLogic.ts`, `taskImport.ts`, `AgendaPage.tsx`, `gepeto.ts`, `GepetoPanel.tsx`, `telionCatalog.ts`, `telionAdapter.ts`, `TelionPanel.tsx`, `SportsPanel.tsx` e testes correspondentes em `src/personal/`.

Ajustados: `domain.ts`, `logic.ts`, `logic.test.ts`, `TrainingPage.tsx`, `PersonalArea.tsx`, `personal.css`, `App.tsx`, README e plano em `docs/superpowers/plans/2026-12-06-telion-agenda.md`.

Snapshot pessoal ganha campos opcionais `tasks` e `sports`; exercícios ganham `plannedReps` e `equipment` opcionais, e resultados de séries temporais ganham `seconds`. Bases anteriores continuam válidas, sem migração destrutiva, novo banco ou alteração do schema financeiro. O arquivo pessoal, controle de conta, cache e proteção de concorrência existentes são reutilizados.

## Validação e limites

- Testes de adapter: texto e equipamento preservados, nenhum dia/carga inferido, importação sem duplicação, fichas e snapshots existentes preservados.
- Testes de agenda: datas/espaços, recorrência por dia, dependências, validação, parser de datas explícitas/incertas, exportação e recorrência ICS.
- Testes da ponte: escopo de consulta, desativação, proposta sem mutação, rejeição de datas/horários/IDs inválidos ou de outro espaço.
- Novos campos opcionais e snapshots antigos validados por testes; suíte financeira anterior incluída na execução completa.
- Validação interativa nesta sessão não concluída: host de navegador indisponível e captura da janela nativa falhou. A prévia sintética local foi compilada, mas não conta como teste visual aprovado.
- Não testadas chamadas reais das ferramentas pelo Dot, importação em calendário externo, login e sincronização Microsoft em dispositivos reais nesta sessão. Nenhum arquivo remoto de produção foi usado como base de testes.
- Suíte completa: 156 testes aprovados em 30 arquivos, incluindo regressão de séries temporais; TypeScript e build de produção/PWA aprovados. Os avisos preexistentes de eval do PDF.js e bundle acima de 500 kB permanecem.
