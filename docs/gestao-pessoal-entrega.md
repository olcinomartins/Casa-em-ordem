# Entrega — gestão pessoal integrada

## Atualização de 25/11/2026 — Rotinas pessoais

A área Cuidados passa a se chamar Rotinas pessoais. Foram incluídas cinco frentes: voz e comunicação; cabelo e pele; oração e Bíblia; amizade e serviço (amigos e novos irmãos); leitura e desenvolvimento. Sugestões abrem o cadastro sem salvar, definir horários ou criar atividades automaticamente. As novas categorias também aparecem em bases anteriores, preservando categorias personalizadas e históricos. Meu Dia usa a nomenclatura de atividades/rotinas. Campos de finalidade, instruções e observações permitem registrar conteúdos, referências de leitura, intenções e aprendizados. Não foi criado um sistema separado de biblioteca, contatos ou acompanhamento de páginas.

Arquivos adicionados: `src/personal/routineAreas.ts` e `routineAreas.test.ts`. Ajustados `domain.ts`, `CarePage.tsx`, `PersonalArea.tsx` e navegação em `App.tsx`. Verificação atual: 137 testes aprovados em 26 arquivos; build registrado ao final da execução. A limitação de validação visual descrita abaixo permanece.

24/11/2026. Alterações locais, sem publicação e sem alteração dos arquivos reais do OneDrive durante o desenvolvimento.

## Funcionalidades

- Navegação principal: Meu Dia, Finanças, Cuidados e Treinos. As cinco páginas financeiras continuam acessíveis dentro de Finanças; painel financeiro permanece como abertura inicial.
- Cuidados: categorias iniciais e expansíveis; produto/procedimento, finalidade, instruções, dose informada, período, múltiplos horários, dias da semana, intervalo em dias, sob demanda, início/fim inclusivos, status, observações e anexos opcionais.
- Imagens JPEG/PNG/WebP/GIF e receitas/documentos PDF de até 2 MB cada. Incorporados no snapshot pessoal para permitir backup autocontido, sem envio aos serviços de interpretação de notas/voz. Limite de 20 MB para o arquivo pessoal.
- Checklist por período, conclusão rápida, não realização, horário efetivo de Fortaleza, notas, correções e histórico diário/semanal/mensal. A conclusão é por ocorrência/data, sem reaproveitar o estado de ontem.
- Revisões de programação: edição, pausa/retomada, conclusão e arquivamento vigoram amanhã, com mensagem na tela. Datas anteriores e registros existentes são preservados. Arquivamento é a exclusão lógica segura, sem apagar histórico.
- Treinos: fichas com dias, grupos, exercícios, séries, repetições, carga em kg, descanso e notas; reutilização dos mesmos identificadores de exercício entre fichas.
- Execução: snapshot da ficha, séries realizadas e valores efetivos, execução anterior, sessão aberta recuperável, finalização parcial, notas e descanso por instante persistido. Carga, repetições, notas e séries são persistidos localmente durante a edição; o envio remoto acontece em segundo plano.
- Histórico e evolução: sessões, frequência semanal, duração, volume efetivo de séries concluídas e gráfico/tabela por exercício. Cardio com modalidade, duração, distância opcional, ritmo e notas.
- Meu Dia usa os mesmos seletores de Cuidados e as fichas/sessões de Treinos; mostra progresso, medicamentos/suplementos entre os cuidados e atalhos. Atualização da data de Fortaleza ao retornar à aba e em intervalo de 15 segundos.
- Backup e restauração pessoais, sincronização manual, mensagens de pendência e recuperação explícita da versão remota com exportação prévia da cópia local.

## Arquivos

Criados em `src/personal/`:

| Arquivo | Responsabilidade |
| --- | --- |
| `domain.ts` | Contratos pessoais versionados, separados de FamilyData |
| `logic.ts` / `logic.test.ts` | Recorrência, revisões, datas, sessões, volume e validação |
| `cloud.ts` / `cloud.test.ts` | Transporte Graph, versão condicional e conflitos |
| `repository.ts` / `repository.test.ts` | Cache, fila, coordenação entre abas e recuperação de pendências |
| `PersonalProvider.tsx` | Estado React por conta, IndexedDB, ações de sincronização e backup |
| `CarePage.tsx` | Cadastro, checklist e histórico de cuidados |
| `TrainingPage.tsx` | Fichas, execução, progresso e cardio |
| `PersonalArea.tsx` | Área pessoal e Meu Dia |
| `personal.css` | Estilos pessoais e navegação responsiva |

Alterados: `src/App.tsx` (navegação e montagem da área pessoal), `src/onedrive.ts` (exposição da identidade estável da conta ativa) e `README.md`. Diagnóstico e plano em `docs/superpowers/`.

## Dados e infraestrutura

Nenhuma migração, alteração de schemaVersion ou exclusão financeira. O banco `casa-em-ordem` e a base familiar remota continuam com o formato existente.

Novo IndexedDB `casa-em-ordem-pessoal`, versão 1, store `accounts`, particionado por `homeAccountId` Microsoft. Snapshot pessoal próprio com `schemaVersion: 1`, `owner`, revisão e coleções de categorias, rotinas, execuções, fichas, sessões e cardio. Nunca usar o nome do membro como autorização.

Arquivo remoto: `/me/drive/root:/CasaEmOrdem-Pessoal-v1.json`, no OneDrive da conta ativa. Criação no primeiro salvamento; 403 ou erro de rede não equivale a ausência do arquivo. Gravação usa eTag/If-Match; criação falha se um arquivo concorrente já existir. Conflitos preservam a cópia local e não substituem o remoto automaticamente.

O repositório fica montado ao alternar entre Finanças e área pessoal. Filas locais e remotas são independentes; Web Locks coordena abas da mesma origem nos navegadores com suporte. Cada alteração adota o cache mais recente antes de editar. Um envio lento não impede salvar novas séries no cache. A confirmação remota compara o snapshot enviado, preserva alterações mais recentes e usa o novo eTag no próximo envio. Cada requisição de rede tem limite de 20 segundos. Erro remoto mantém o cadastro salvo localmente e sinaliza envio pendente.

Nenhum serviço pago, dependência ou permissão Microsoft adicional foi introduzido. O armazenamento utiliza a cota disponível da conta existente. Como na base atual, o cache do navegador não é criptografado pela aplicação; use perfil de navegador e aparelho protegidos. Pertencer à família não concede acesso ao arquivo pessoal; compartilhá-lo manualmente no OneDrive concede acesso ao seu conteúdo.

## Executar e validar

1. No projeto com dependências já instaladas: `npm run dev`.
2. Usar a URL local já cadastrada no aplicativo Microsoft e a conta autorizada. O fluxo financeiro atual continua exigindo a base familiar no OneDrive.
3. Abrir cada uma das cinco páginas financeiras e conferir os registros existentes.
4. Em Cuidados, criar uma rotina com dois horários, outra em dias específicos e um tratamento com fim em sete dias. Marcar uma ocorrência, atualizar a página e conferir registro/horário/notas.
5. Consultar amanhã: as conclusões de hoje não devem aparecer como concluídas. Editar/pausar uma rotina e conferir vigência amanhã e preservação de hoje. Arquivar e conferir histórico.
6. Anexar imagem/PDF sintéticos e baixar; testar erros de tamanho/tipo. Não usar prescrições reais para um teste de interface.
7. Criar ficha de teste, iniciar sessão, alterar carga/repetições, sair do campo e marcar série. Atualizar a página, retomar e finalizar parcialmente. Editar a ficha e conferir que o histórico usa o snapshot anterior.
8. Repetir o exercício numa sessão posterior, verificar execução anterior, gráfico, volume e duração. Registrar cardio com e sem distância.
9. Abrir Meu Dia e confrontar cuidados/treinos com as telas de origem.
10. Exportar backup pessoal e restaurá-lo na mesma conta com confirmação. Backup de outra conta deve ser rejeitado.
11. Testar perda de rede, atualizar após restabelecer a conexão e usar Sincronizar. Se houver conflito entre aparelhos, exportar a cópia local antes de recuperar a versão remota. Não resolver conflito com exclusão de arquivo.
12. Conferir em desktop e celular; testar troca de conta sem exibir dados pessoais da anterior.

## Verificação automatizada e limites

- `npm test`: 135 testes aprovados em 25 arquivos (108 testes anteriores e 27 novos).
- Testes novos: fuso, mudança de mês/ano, duração, dias específicos, múltiplos horários, intervalos, revisão histórica, pausa/retomada, demanda, arquivamento, validação de backup/conta, snapshot de sessão, volume, 403/404, criação concorrente, conflito 412, mudança durante download, token não enviado ao host temporário, cache antes da rede, falha local, falha remota, reabertura, serialização, carregamento concorrente, abas, resposta perdida após upload, nova gravação local com upload lento e recuperação protegida contra alteração não exportada de outra aba.
- TypeScript e build de produção verificados; geração da PWA incluída. Avisos preexistentes: eval no PDF.js e bundle acima de 500 kB.
- Revisão independente identificou problemas de estado React, ciclo de vida, repetição de cadastro em erro de rede e atraso de gravação local durante rede lenta; corrigidos e adicionada cobertura de regressão do repositório.
- Verificação visual interativa **não concluída**: o host de navegador integrado estava indisponível e a janela nativa do Chrome estava minimizada sem operação de ativação disponível nesta sessão. Foi preparada prévia local sintética em `tmp/`, ignorada pelo Git, mas não tratada como teste aprovado.
- Login Microsoft, criação do arquivo pessoal, sincronização entre aparelhos e anexos em contas reais **não exercitados nesta sessão**. Transporte foi testado com respostas simuladas; validar roteiro acima antes de publicar para uso habitual.

## Pendências e próximos passos

1. Executar validação visual desktop/celular e sincronização autenticada com dados de teste.
2. Receber o código do aplicativo de academia, inventariar seus recursos e integrar gradualmente pelos contratos pessoais. Nada desse projeto foi presumido ou integrado.
3. Lembretes com aplicativo fechado e push não foram implementados. Descanso mostra contagem ao retornar, sem promessa de alarme em segundo plano.
4. Compartilhamento seletivo entre familiares e resolução automática de conflito de saúde permanecem fora desta entrega; atualmente a recuperação é explícita e preserva backup.
5. Para anexos maiores ou histórico muito extenso, separar binários em pasta pessoal pode ser evolução futura. O limite atual mantém a solução simples e sem nova infraestrutura.

Referências técnicas consultadas: [download em aplicações JavaScript](https://learn.microsoft.com/en-us/graph/api/driveitem-get-content?view=graph-rest-1.0), [upload de conteúdo](https://learn.microsoft.com/en-us/graph/api/driveitem-put-content?view=graph-rest-1.0) e [comportamento de conflito do driveItem](https://learn.microsoft.com/en-us/graph/api/resources/driveitem?view=graph-rest-1.0).
