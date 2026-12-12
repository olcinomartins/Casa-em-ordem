# Cabeçalho comum e treino livre

## Navegação

As quatro áreas principais são Início, Rotinas, Finanças e Treinos. Rotinas reúne Tarefas, Hábitos, Agenda e Compras; as responsabilidades compartilhadas e o supermercado usam a mesma base financeira de antes, apenas mudaram de lugar. O início soma tarefas pessoais e compartilhadas e resume compras, pagamentos, hábitos e treino.

O cabeçalho único mantém o título, o sino e Hoje/Amanhã/data nas mesmas posições. A seleção do dia é compartilhada entre áreas; em Finanças também seleciona o mês correspondente. Filtros financeiros adicionais ficam recolhidos. Não há vídeos de exercícios.

## Avisos e recuperação

O sino permanece em todas as áreas e fica vermelho intenso quando há falha de sincronização ou recuperação financeira pendente. Mensagens, nova tentativa e ferramentas de backup ficam dentro dele.

- O token Microsoft usa a conta ativa, mesmo quando outra conta é a primeira no cache.
- Pendências pessoais retomam o envio ao reabrir quando o arquivo remoto continua na versão esperada. O app tenta novamente ao recuperar conexão/foco e periodicamente, sem sobrescrever conflitos.
- A reconexão financeira tenta enviar o estado pendente antes de adotar o remoto, com proteção contra edições concorrentes.
- Na reabertura, pendências financeiras são preservadas separadamente antes de adotar a base oficial. Recuperações anteriores são conciliadas com novas pendências para não serem perdidas. O sino permite exportar ou conciliar registros; exclusões da cópia antiga não são aplicadas automaticamente.

## Treinos

Uma ficha define exercícios, séries, repetições e descanso antes de iniciar. Na execução, o campo principal é a carga de cada série; repetições vêm da ficha e podem ser corrigidas opcionalmente. A última carga e o histórico ficam disponíveis por exercício.

É possível trocar livremente de exercício, com séries pendentes ou descanso em andamento. A checklist distingue séries feitas e pendentes. Encerrar antes de completar mantém o histórico parcial e não soma um treino concluído.

Cada data pode ficar sem plano, receber uma ficha ou ser marcada como descanso. A sugestão de próxima ficha considera a última sessão totalmente concluída e não cria sessões. Só Começar, em Hoje, inicia uma sessão. Dias de descanso/sem plano não geram pendência de treino no início. Mudanças de ficha não reescrevem sessões anteriores.

## Validação

178 testes em 38 arquivos, TypeScript e build de produção. Testes de regressão cobrem conta ativa, retomada de envio, preservação cumulativa de recuperação financeira, dias de descanso, séries fora de ordem e duração de exercícios antigos. A prévia fictícia foi conferida em 320 e 390 pixels, incluindo sino vermelho, troca entre áreas e avanço com séries pendentes.

O navegador disponível estava sem sessão Microsoft conectada. Não foi possível confirmar gravação no OneDrive real do usuário; nenhum arquivo real foi substituído nos testes. A inspeção visual terminou quando o usuário retomou o navegador. Não houve teste em iPhone físico.
