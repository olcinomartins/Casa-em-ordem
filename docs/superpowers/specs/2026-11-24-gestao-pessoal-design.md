# Gestão pessoal integrada — diagnóstico e proposta

Data: 24/11/2026. Estado: implementação autorizada pelo usuário, com escolhas técnicas delegadas e validação ao final. Escolhida alternativa A, arquivo pessoal por conta Microsoft, sem novos serviços pagos. O diagnóstico abaixo registra a base anterior às alterações; o estado final está em `docs/gestao-pessoal-entrega.md`.

## Objetivo e limites

Evoluir Casa em Ordem com Cuidados, Treinos e Meu Dia, preservando todas as telas financeiras, dados, importadores, autenticação e sincronização. Implementar incrementalmente, sem dependências novas por padrão, sem migrações destrutivas e sem integração antecipada com o projeto ainda indisponível do amigo.

## Diagnóstico do código existente

| Área | Constatação | Evidência |
| --- | --- | --- |
| Plataforma | React 18, TypeScript, Vite 6; aplicação estática PWA | `package.json`, `vite.config.ts`, `src/main.tsx` |
| Organização | Componentes e regras financeiras em `src`; grande concentração de telas e estado em `App.tsx`; regras específicas já extraídas em arquivos testáveis | `src/App.tsx`, `src/finance.ts`, `src/paymentSchedule.ts` |
| Navegação | Estado React `Page`, sem biblioteca de rotas; cinco páginas com blocos ordenáveis e preferências compartilhadas | `src/App.tsx`, `src/sharedLayout.ts` |
| Persistência local | IndexedDB `casa-em-ordem`, versão 1, store `data`, snapshots `family` e `recovery`; localStorage para preferências e sessão | `src/storage.ts`, `src/uiPreferences.ts` |
| Persistência remota | JSON familiar no OneDrive via Microsoft Graph; eTag/If-Match, reconciliação por ID, revisão e data; fila de mutações | `src/onedrive.ts`, `src/familyMerge.ts`, `src/App.tsx` |
| Autenticação | MSAL Microsoft; lista de e-mails no frontend; acesso efetivo ao arquivo depende do OneDrive | `src/onedrive.ts`, `allowAccount` em `src/App.tsx` |
| Associação pessoal | Campos Member e currentMember para Olcino/Mari/Ambos; não constituem isolamento de leitura na base familiar | `src/domain.ts`, `src/App.tsx` |
| Visual | CSS global, verde/sálvia/creme, DM Sans/Fraunces, painéis, formulários, indicadores, ícones Lucide e regras responsivas | `src/styles.css`, componentes em `src/App.tsx` |
| Serviços | Importação SheetJS/PDF.js, leitura de notas e áudio por serviço externo; exportação JSON e agenda ICS | `src/importer.ts`, `src/receipts.ts`, `src/voice.ts`, `src/ics.ts` |
| Notificações | Central visual de pendências; PWA e temporizadores de atualização. Não foi identificada entrega push de lembretes em segundo plano | `NotificationBell` em `src/App.tsx`, `vite.config.ts` |
| Automação | GitHub Actions roda testes, build e publicação Pages ao receber push em main | `.github/workflows/deploy.yml` |
| Testes | Vitest; 22 arquivos e 108 testes passaram na auditoria | `npm test` |

O README descreve funcionamento local sem Microsoft, mas o fluxo atual de abertura exige e-mail autorizado e leitura bem-sucedida da base remota. Não alterar esse comportamento incidentalmente nesta entrega.

### Riscos concretos

1. Guardar receitas/medicamentos no JSON familiar expõe esses dados aos demais leitores do arquivo. Filtrar por Member na interface não fornece privacidade.
2. A lista de e-mails no frontend não substitui permissões no OneDrive. Um identificador de proprietário tampouco protege um arquivo compartilhado.
3. Adicionar campos ao snapshot familiar sem atualizar merge, exportação e restauração pode perder alterações dos módulos novos. A proposta evita usar esse snapshot para os novos módulos.
4. Alterar `Page` exige acompanhar os mapas de blocos, preferências e cabeçalhos. Novas áreas não devem receber controles financeiros por engano.
5. Exclusões físicas e edições de recorrência podem apagar histórico ou ressuscitar registros durante merge. Usar arquivamento e revisões com vigência.
6. Datas baseadas em UTC ou no fuso do aparelho podem deslocar tarefas. Usar datas civis de America/Fortaleza e instantes ISO separados.
7. Upload de saúde não deve reutilizar o serviço de interpretação de notas/áudio. Nenhuma interpretação médica automática foi solicitada.

## Alternativas de persistência

**A — Arquivo pessoal por conta Microsoft (recomendação).** Novos dados em arquivo próprio no OneDrive do usuário autenticado, cache IndexedDB separado por identidade estável da conta. Mantém a plataforma existente e sincronização entre aparelhos, sem compartilhar automaticamente dados de saúde. Exige provisionamento seguro do novo arquivo e controle próprio de concorrência. Não modifica permissões da base financeira.

**B — Mesmo arquivo familiar, registros associados ao membro.** Reaproveita o pipeline atual, mas todos com acesso ao arquivo podem ler os dados de todos. Exige atualizar merge e compatibilidade e só atende se o compartilhamento de saúde for intencional. Não satisfaz isolamento de leitura por usuário.

**C — Apenas IndexedDB separado por conta.** Persistente no aparelho e sem envio à família, mas sem recuperação/sincronização automática em outros aparelhos. Limpar dados do navegador elimina essa cópia se não houver backup. Útil apenas se a limitação for aceita expressamente.

Escolha do implementador após autorização para executar: A, priorizando o requisito de isolamento e a infraestrutura atual sem novos custos de serviços.

## Estrutura proposta

Manter o estado de navegação existente, sem adicionar roteador. Navegação principal: Meu Dia | Finanças | Cuidados | Treinos. Finanças conserva as cinco páginas atuais como navegação interna; a abertura atual do painel financeiro permanece até validar Meu Dia.

```text
src/personal/
  domain.ts          contratos versionados dos novos dados
  dates.ts           data civil, fuso e intervalos
  recurrence.ts      ocorrências derivadas e chaves estáveis
  repository.ts     carregamento, gravação, concorrência e escopo da conta
  PersonalProvider.tsx
  care/             formulários, checklist e histórico
  training/         fichas, execução, cardio e histórico
  day/              seletores e painel Meu Dia
```

Reutilizar tokens CSS, painéis, botões e ícones existentes. Extrair componentes visuais pequenos somente quando necessário, sem refatorar telas financeiras.

## Modelo e regras

Snapshot pessoal com versão própria, identidade proprietária, revisões e coleções de categorias, produtos, rotinas, execuções de cuidados, exercícios, fichas, sessões e cardio. Chaves do cache incluem a identidade Microsoft; nunca usar apenas o nome Olcino/Mari para autorização. Limpar estado em memória na troca de conta e impedir aplicação de respostas atrasadas da conta anterior.

Cuidados: produto/procedimento separado da programação; doses, instruções e frequência armazenadas exatamente como informadas. Categorias iniciais do pedido, expansíveis. Rotina com status ativo/pausado/concluído, início/fim inclusivos, períodos e horários, dias da semana, intervalo personalizado e opção sob demanda. Validar nome, datas, horários e duplicidades, sem sugerir prescrição.

Recorrência: calcular ocorrências a partir de uma revisão da rotina e de uma data civil, sem materializar uma lista infinita. Chave de ocorrência inclui rotina, revisão, data e horário. Revisões possuem vigência para que editar, pausar ou retomar afete a programação futura sem reescrever dias anteriores. Sob demanda aparece em área própria, fora do denominador de tarefas programadas.

Execução de cuidados: referência à ocorrência, data civil, realizada/não realizada, instante efetivo e observação; conservar descrição relevante como snapshot histórico. Permitir correção explícita do registro passado sem alterar a rotina. Arquivar/excluir rotina impede novas ocorrências, preservando execuções e revisões. Histórico por dia, semana e mês usa os mesmos seletores do checklist. Por padrão, edições de programação vigoram no dia seguinte; o encerramento da rotina cancela apenas pendências futuras e preserva ocorrências do dia já registradas, sem gerar duplicatas por revisão.

Anexos opcionais: imagens e documentos no snapshot pessoal, com limites de 2 MB por anexo e 20 MB por snapshot. Decisão de implementação: incorporar anexos pequenos como data URLs permite manter backup autocontido e o mesmo modelo JSON/OneDrive, sem criar gerenciador de arquivos ou novas dependências. Sem URLs públicas ou envio ao serviço de IA. Não misturar binários no JSON financeiro.

Treinos: catálogo de exercícios com identificador estável; fichas com dias, grupos, séries, repetições, carga, descanso e notas. Iniciar sessão cria snapshot da ficha. Cada série registra execução real separada do planejado; salvar progresso durante a sessão, permitir finalizar incompleta e retomar sessão aberta. Edição da ficha não altera sessões antigas.

Progressão: execução anterior do mesmo exercício pelo ID; contagem de sessões finalizadas, frequência semanal, duração e volume das séries realizadas com carga/repetições numéricas. Manter unidades explícitas e não somar métricas incompatíveis. Descanso usa instante de término persistido, sem depender de contagem por intervalos ou prometer alarmes com app fechado.

Cardio: modalidade, data, duração, distância opcional e observações; ritmo calculado apenas com duração e distância válidas e unidades conhecidas. Permitir atividades que não tenham distância.

Meu Dia: consumir seletores de ocorrências, execuções e fichas programadas. Mostrar cuidados por período, medicamentos/suplementos e treino do dia, progresso e atalhos. Não copiar registros nem reimplementar regras. Atualizar data ao retornar à aba e ao cruzar meia-noite em Fortaleza.

## Persistência e compatibilidade

Novo arquivo remoto com versão independente e controle eTag. Gravações serializadas, conflito apresentado explicitamente; não aplicar política silenciosa de última gravação para execuções concorrentes. Cache só sinaliza sincronização após confirmação remota. Erros não descartam alterações locais nem criam um arquivo novo automaticamente após falha de permissão. Persistir alterações pendentes no cache da conta antes do envio e recuperá-las após reabrir; carregar a versão remota nunca substitui silenciosamente uma sessão local ainda não sincronizada.

Separar criação inicial de arquivo inexistente de erro de rede/403. Particionar cache por conta em novo armazenamento, sem migrar/apagar o store financeiro. Exportação pessoal separada da financeira; restauração exige validação estrutural e confirmação do escopo da conta. Não alterar schemaVersion 1 de FamilyData.

Compartilhamento familiar de cuidados poderá ser uma funcionalidade futura explícita. Não assumir compartilhamento implícito por pertencer à família. Não adicionar banco/servidor ou Supabase nesta etapa.

## Plano incremental e critérios de validação

1. **Diagnóstico e decisão de acesso:** registrar esta auditoria e resultados da base; validar A/B/C antes de persistir dados de saúde.
2. **Estrutura:** contratos pessoais, repositório isolado e navegação por módulos; testar abrir todas as páginas financeiras, logout/troca de conta, erros de rede e cache. Nenhuma migração financeira.
3. **Cuidados:** cadastro/edição/categorias/arquivamento, revisões de recorrência, checklist e histórico; testar dias específicos, múltiplos horários, início/fim, sete dias, pausa/retomada, sob demanda, virada de data e correção histórica.
4. **Treinos:** fichas/exercícios, sessões persistentes por série, retomada, finalização parcial, cardio, indicadores e histórico; testar snapshot da ficha, execução anterior, volumes, duração, recarga e temporizador.
5. **Meu Dia:** seletores compartilhados, navegação rápida e atualização da data; confrontar totais com os módulos de origem.
6. **Validação:** `npm test` e `npm run build`; testes de regressão dos módulos novos; verificação visual em celular e desktop; exercício autenticado de sincronização, concorrência e troca de conta com dados de teste, sem tocar registros reais.

Para cada etapa: entregar fluxo completo, tratamento de erro e persistência comprovada. Não publicar nem modificar arquivos remotos reais durante testes sem necessidade. Não marcar requisitos de interface ou autenticação como validados somente por testes unitários.

## Estado da entrega da auditoria

- Arquivo criado: este diagnóstico e proposta.
- Código de produto e banco de dados: sem alteração.
- Dependências: nenhuma instalada.
- Base de testes: 22 arquivos, 108 testes aprovados.
- Build: `npm run build` aprovado (TypeScript, Vite e geração PWA). Avisos existentes: uso de eval no PDF.js e bundle acima de 500 kB.
- Testes visuais, login e sincronização reais: ainda não executados.
- Módulos Cuidados, Treinos e Meu Dia: ainda não implementados.
- Pendência imediata: política de acesso aos dados pessoais e validação deste desenho.
- Integração do projeto do amigo: aguardar disponibilização do código, depois inventariar, comparar e propor integração incremental.
