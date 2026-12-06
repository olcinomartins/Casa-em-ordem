# Gestão pessoal integrada — Implementation Plan

> Execução autorizada pelo usuário em 24/11/2026, com decisões técnicas a cargo do implementador e validação ao final. Usar superpowers:subagent-driven-development para unidades independentes.

**Goal:** Entregar Cuidados, Treinos e Meu Dia sem alterar dados financeiros e sem infraestrutura paga.
**Architecture:** Snapshot pessoal independente no OneDrive da conta Microsoft, IndexedDB por conta, concorrência explícita. Regras puras compartilhadas pela interface e Meu Dia.
**Tech Stack:** React, TypeScript, idb, MSAL, Microsoft Graph, Vitest; sem novas dependências.
**Spec:** `docs/superpowers/specs/2026-11-24-gestao-pessoal-design.md`.

## Restrições
- Não modificar schema nem conteúdo financeiro; trabalhar no checkout aberto, preservando arquivos locais.
- Não publicar, enviar dados reais ou instalar serviços pagos.
- Datas civis America/Fortaleza; históricos não são reescritos por edições futuras.
- O aplicativo de academia futuro será avaliado quando disponível; não presumir seus contratos.

## Foco da revisão
- Troca de conta e respostas assíncronas não podem expor dados da conta anterior.
- Conflito remoto deve preservar cache pendente e oferecer recuperação explícita.
- Datas, múltiplos horários e pausa não podem duplicar execuções.
- Sessão incompleta e ficha editada não podem apagar a execução histórica.
- Formulários e tabelas precisam funcionar em telas pequenas.

## Tarefas
- [x] Contratos em `src/personal/domain.ts`, regras em `logic.ts` e testes `logic.test.ts`: escrever testes, observar falha, implementar e verificar recorrência, fuso, revisões e sessões.
- [x] Persistência em `cloud.ts`, `repository.ts`, `PersonalProvider.tsx`, testes de transporte/conflitos: cache por conta, fila de gravações, arquivo pessoal, erros recuperáveis e exportação.
- [x] `CarePage.tsx`: cadastro completo, categorias expansíveis, anexos, revisões, checklist, registros e histórico. Consumir `usePersonal()` e seletores puros.
- [x] `TrainingPage.tsx`: fichas, exercícios, sessões por série, descanso, execução anterior, progressão e cardio. Consumir os mesmos contratos.
- [x] `PersonalArea.tsx` e `App.tsx`: Meu Dia e navegação modular, sem substituir páginas financeiras. CSS restrito à área pessoal.
- [x] Revisão independente, testes completos, build e documentação de entrega.
- [ ] Validação visual desktop/celular e teste autenticado em OneDrive: impedidos nesta sessão por indisponibilidade do acesso ao navegador. Não tratados como aprovados.

## Registro de execução
- Diagnóstico anterior: 108 testes aprovados, build aprovado.
- Decisão: arquivo pessoal por conta, sem compartilhamento automático de saúde; usuário autorizou executar com julgamento técnico e custo zero de novos serviços.
- Sem commits automáticos ou deploy; entregar alterações para validação local.
- Testes finais: 135 aprovados, 25 arquivos. Revisão resultou em publicação do commit local antes da rede, estado local de campos de sessão, montagem persistente do provider, filas locais/remotas independentes e Web Locks com adoção de cache recente. Confirmações remotas preservam edições posteriores ao envio; recuperação exige que o backup corresponda à cópia local atual.
- Prévia sintética preparada em tmp, sem rede Microsoft e fora da publicação; acesso visual não disponível, documentado em `docs/gestao-pessoal-entrega.md`.
