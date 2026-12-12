# Uso diário simplificado

Mantido o visual Télion e a infraestrutura existente, sem dependências ou serviços novos.

Atualização visual: data abreviada (12/dez/26), ações de rotina ✓/× na mesma linha (tocar na ação selecionada desfaz), início de treino ▶ e confirmação de série ✓ ao lado de reps/carga. Rotinas em duas colunas quando há espaço e uma coluna no celular, sem empilhar os botões abaixo do nome. Títulos dos exemplos foram abreviados apenas na apresentação. Revisão visual em 320 e 390 pixels e confirmação de série/descanso em prévia fictícia; sem teste em iPhone físico.

- Meu Dia resume as tarefas de todos os espaços, rotinas, treino e pagamentos pendentes da semana selecionada (segunda a domingo). Pagamentos liquidados e dispensados não entram na contagem; projeções recorrentes são deduplicadas e não gravam registros.
- Agenda abre na captura por título. Para hoje/este dia traz a tarefa ao dia selecionado; Dia/horário permite agendar ou devolver à lista. Importação e recorrências continuam nas opções avançadas.
- Rotinas abre na checklist por período, com Feito, Não fiz e Desfazer. Cinco exemplos editáveis cobrem voz, cabelo/pele, oração/Bíblia, amizades e leitura. Ajustes de rotinas existentes valem a partir de amanhã, preservando o passado.
- Treino oferece quatro fichas demonstrativas: peito/ombro com abdominal, costas com abdominal, bíceps/tríceps e pernas. Não impõe dias. Os valores 3×10, descanso de 60 segundos e carga inicial zero servem para testar; ajuste conforme sua ficha em Opções avançadas.
- A sessão mostra um exercício por vez, repetições/carga efetivamente informadas e descanso por instante absoluto persistido. Próximo exercício fica disponível depois das séries e descanso; encerramento incompleto preserva as séries e não soma um treino concluído no início.

Os exemplos são adicionados por um botão e têm identidades estáveis: repetir a ação não duplica nem sobrescreve edições. Os testes usam dados fictícios; nenhuma ficha ou rotina foi gravada diretamente na conta real durante o desenvolvimento.

Validação: 166 testes em 35 arquivos; TypeScript e build de produção. Revisão nativa da prévia isolada conferiu resumo e instalação das cinco rotinas. A conferência visual não incluiu iPhone físico nem autenticação real no OneDrive.
