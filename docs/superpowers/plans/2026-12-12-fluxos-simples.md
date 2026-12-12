# Fluxos simples para o dia a dia

Pedido explícito: manter o visual aprovado e simplificar início, rotinas, tarefas/calendário e treino, com exemplos prontos e acompanhamento do dia. Executar sem novas confirmações, testar e publicar no endereço existente. Usar subagent-driven-development para interfaces independentes.

## Decisões
- Início: somente highlights, progresso de hoje, resumo do treino/rotinas/tarefas e quantidade de pagamentos da semana. Sem biblioteca/formulários/calendário semanal na frente.
- Navegação por data: Hoje, Amanhã e escolher data, em vez de semana/calendário completos por padrão.
- Tarefas: lista de captura; nome obrigatório, data/hora opcionais; Trazer para hoje e agendamento inline por dia/hora. Concluir/desfazer por dia; pendências continuam visíveis sem apagar histórico. Campos existentes preservados nas opções avançadas.
- Rotinas: checklist simples com Feito/Não fiz, exemplos das cinco frentes já solicitadas; cadastro nome/período/dias/horário opcionais e detalhes avançados fora do caminho principal. Sem inventar medicamento, dose ou receita.
- Treinos: quatro fichas de demonstração na divisão descrita (peito/ombro+abdômen, costas+abdômen, braços, pernas). Interpretação explícita de braços como bíceps/tríceps; valores apenas de teste, sem prescrição personalizada. Um exercício por vez, marcar série, descanso automático e próximo exercício; histórico existente preservado.
- Dados: mesmos arquivos pessoais/financeiros, registros existentes de feito/não fiz em rotinas, sem campos novos, sem migrações destrutivas ou dependências novas. Exemplos idempotentes, adicionados ao usar sem sobrescrever fichas/rotinas já cadastradas.

## Etapas
- [x] Resumo financeiro semanal e status de conclusão de treino, com testes.
- [x] Fluxo de treino e exemplos editáveis.
- [x] Checklist de rotinas e exemplos.
- [x] Lista de tarefas e agendamento mínimo.
- [x] Início de highlights e acesso às telas avançadas existentes.
- [x] Revisão, 166 testes e build de produção. Publicação e verificação do site acompanhadas pelo workflow do commit.
