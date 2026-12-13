# Fichas, histórico e combinados

A entrada de Treinos mostra as fichas e a quantidade de sessões totalmente concluídas nos últimos sete dias, incluindo a data selecionada. Fichas sem conclusão aparecem com zero. Sessões parciais continuam no histórico, identificadas como parciais. O histórico fica acessível antes de iniciar uma ficha.

Escolher uma ficha abre a prévia com últimas cargas; Começar inicia a sessão explicitamente. Uma sessão aberta pode ser retomada. A sessão contém somente a checklist de exercícios expansíveis: tocar abre os campos logo abaixo, tocar novamente recolhe. Os títulos dos exercícios não têm numeração. Recolher mantém os campos digitados, e trocar de exercício continua livre.

A seleção usa uma única linha de letra e contagem (A 0, B 1…). O nome completo aparece ao escolher. Na prévia, o exercício fica à esquerda e o resumo em duas linhas à direita: séries/repetições/descanso e última carga. Cargas diferentes na última sessão aparecem como intervalo compacto. O aviso genérico dos exemplos não é mostrado; os dados gravados são preservados.

Para combinar exercícios, use Editar na ficha, organize a ordem pelas setas e marque Combinar com anterior. Séries e descanso são compartilhados entre os componentes; repetições e carga permanecem próprias de cada exercício. Alterar a ficha vale para as próximas sessões, sem reescrever o histórico.

Exemplo: Crossover + Supino reto, três rodadas, dez repetições de cada. Cada rodada contém um registro de carga/OK para Crossover e outro para Supino: seis registros no total. O descanso começa apenas quando os dois componentes da rodada estiverem feitos. Corrigir uma carga já registrada não reinicia o descanso; preencher fora de ordem não conclui as séries restantes.

Tênis e mobilidade foram retirados da interface de treinos. Registros antigos permanecem preservados nos backups.

O histórico permite editar data, cargas, repetições/segundos, séries feitas e observações de sessões encerradas. Apagar está disponível também para sessões em andamento, com confirmação e Desfazer enquanto a tela permanece aberta. Os ajustes alteram apenas o registro, preservando a ficha original; contagem semanal e últimas cargas são recalculadas. Alterações concorrentes impedem salvar ou apagar sobre dados mais recentes. A lista oferece Ver todos para registros antigos.

Validação: 188 testes em 40 arquivos, incluindo limites de sete dias, zeros, sessões parciais, cargas separadas, descanso por rodada, edição/reordenação de grupos, edição/exclusão do histórico e compatibilidade com backups. TypeScript/build de produção. A inspeção visual desta entrega foi limitada pela retomada manual do navegador; nenhum teste alterou dados reais da conta Microsoft.
