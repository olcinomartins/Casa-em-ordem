# Escolha de fichas e combinados

Executar e publicar a evolução autorizada, usando subagent-driven-development para a interface de treino independente dos helpers e validação.

- Entrada mostra fichas com quantidade de sessões totalmente concluídas nos sete dias encerrados na data selecionada, incluindo zeros. Sessões parciais aparecem no histórico, sem contar como ficha concluída.
- Selecionar ficha abre prévia com últimas cargas, sem iniciar sessão; Começar é explícito. Histórico acessível antes da escolha.
- Sessão mostra somente checklist expansível, sem numeração nos títulos dos exercícios. Tocar expande/retrai séries no próprio item; navegação livre e registros preservados ao recolher.
- Combinados são exercícios separados ligados por combinationId opcional. Três rodadas A+B equivalem a seis registros de carga, dois por rodada. Cada componente mantém reps/carga/OK próprios; descanso dispara somente após os componentes da rodada. Registros fora de ordem e correções não criam descansos falsos.
- Editor permite combinar com exercício anterior e desfazer agrupamento, preservando histórico/snapshots. Mesma infraestrutura e compatibilidade com backups anteriores.
- Remover tênis e mobilidade da navegação, preservando registros antigos nos backups.
- Testar regras de contagem/descanso e compatibilidade, revisar interface, build e publicação no Pages existente.
