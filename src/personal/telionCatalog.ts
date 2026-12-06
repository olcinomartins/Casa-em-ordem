// Fonte: aplicativo Télion do ZIP fornecido pelo usuário, lib/workouts.ts.
// Somente catálogo de dados revisado; programação original não importada.
export const TELION_SOURCE = "Télion · lib/workouts.ts (ZIP fornecido)";
export type WorkoutId = "A" | "B" | "C" | "D" | "E";
export type Exercise = { id: string; name: string; sets: number; reps: string; category: string; equipment: string; hint?: string };
export type Workout = { id: WorkoutId; name: string; subtitle: string; focus: string; note: string; exercises: Exercise[] };

export const WORKOUTS: Record<WorkoutId, Workout> = {
  A: {
    id: "A", name: "Superiores · força", subtitle: "Peito, costas, ombro e antirrotação", focus: "FORÇA + CONTROLE",
    note: "Alterne supino e remada com 1–2 repetições em reserva e 60–90 s de descanso (o timer começa em 30 s: use +30 s). Face pull, Pallof e rotação externa são leves, sem falha, para preservar o tênis à noite. Crossovers são opcionais, fora da ficha principal.",
    exercises: [
      { id: "supino", name: "Supino com halteres", sets: 3, reps: "5–6", category: "Força", equipment: "Banco regulável + halteres", hint: "Sem prender a respiração; deixe 1–2 repetições em reserva." },
      { id: "remada", name: "Remada baixa sentada na polia", sets: 3, reps: "6–8", category: "Força", equipment: "Polia baixa + puxador; apoio estável para os pés", hint: "Use banco ou posição no chão apenas se conseguir manter apoio firme e coluna estável. Peça ajuda no ajuste inicial." },
      { id: "facepull", name: "Face pull na polia", sets: 3, reps: "10–12", category: "Estabilidade", equipment: "Polia alta + corda", hint: "Sua série extra virou parte da ficha. Carga leve, ombros relaxados e cotovelos controlados; não vá à falha antes do tênis." },
      { id: "pallof", name: "Pallof press na polia", sets: 2, reps: "8/lado", category: "Core · antirrotação", equipment: "Polia na altura do peito + pegador", hint: "Resista à rotação do tronco, sem girar o corpo. Escolha carga moderada e mantenha a lombar neutra; ambos os lados contam como uma série." },
      { id: "externa", name: "Rotação externa do ombro na polia", sets: 1, reps: "12/lado", category: "Controle do ombro", equipment: "Polia ajustável + pegador individual", hint: "Finalização leve para o manguito; cotovelo junto ao corpo, sem compensar com tronco. Não force amplitude nem chegue à falha no dia de tênis." },
    ],
  },
  B: {
    id: "B", name: "Pernas · força", subtitle: "Agachamento e cadeia posterior", focus: "FORÇA DE BASE",
    note: "Leg press é a base enquanto você ganha mobilidade para agachar. A flexora complementa o trabalho de posterior de coxa. Se houver tênis à noite, faça a flexora com apenas 1 série leve (ou pule) e reduza a carga do treino. Priorize execução e descanso, mesmo que precise deixar o acessório para depois.",
    exercises: [
      { id: "agachamento", name: "Leg press com anilhas", sets: 3, reps: "5–6", category: "Força", equipment: "Leg press · foto 3", hint: "Ajuste banco, travas e amplitude com professor; não deixe a lombar arredondar nem busque profundidade forçada." },
      { id: "romeno", name: "Terra romeno com halteres", sets: 2, reps: "6–8", category: "Força", equipment: "Dois halteres", hint: "Reduza a amplitude ou substitua se houver dor lombar. Não prenda a respiração." },
      { id: "flexora", name: "Cadeira flexora sentada", sets: 2, reps: "8–10", category: "Posterior de coxa", equipment: "Matrix flexora/extensora · foto 2 (modo flexora)", hint: "Complemento para a frenagem e o impulso das pernas. Ajuste o modo flexora com ajuda; se jogar tênis nesta noite, faça no máximo 1 série leve ou pule." },
      { id: "panturrilha", name: "Panturrilha em pé", sets: 2, reps: "10–12", category: "Suporte", equipment: "Solo ou step baixo; halter opcional", hint: "Suba com controle; use apoio para o equilíbrio se necessário." },
    ],
  },
  C: {
    id: "C", name: "Superiores · controle", subtitle: "Puxada, ombro e estabilização", focus: "FORÇA + OMBROS",
    note: "Treino moderado para preservar os ombros para o tênis de domingo. A remada baixa entra como segundo ângulo de puxada, com carga controlada. Mantenha o desenvolvimento sentado com halteres, sem exigir amplitude que arqueie a lombar.",
    exercises: [
      { id: "puxada", name: "Puxada alta na polia", sets: 3, reps: "6–8", category: "Força", equipment: "Polia alta + barra longa", hint: "Ajuste banco e apoio de pernas; não se incline para compensar o peso." },
      { id: "remada", name: "Remada baixa sentada na polia", sets: 2, reps: "8–10", category: "Controle escapular", equipment: "Polia baixa + puxador; apoio estável para os pés", hint: "Carga moderada, sem impulso e sem compensação lombar. Evite falha para chegar bem ao tênis de domingo." },
      { id: "desenvolvimento", name: "Desenvolvimento com halteres sentado", sets: 2, reps: "6–8", category: "Força", equipment: "Banco com encosto + 2 halteres", hint: "Carga moderada; pare antes de perder o controle ou arquear a lombar. Não force amplitude do ombro." },
      { id: "externa", name: "Rotação externa do ombro na polia", sets: 1, reps: "12/lado", category: "Estabilidade", equipment: "Polia baixa/ajustável + pegador individual", hint: "Cotovelo junto ao corpo; resistência leve e sem compensar com tronco." },
      { id: "prancha", name: "Prancha lateral", sets: 1, reps: "20–30 s/lado", category: "Core", equipment: "Colchonete", hint: "Respire durante a sustentação." },
    ],
  },
  D: {
    id: "D", name: "Pernas · estabilidade", subtitle: "Unilateral, posterior e core", focus: "ESTABILIDADE + CORE",
    note: "Segunda-feira após o tênis: trabalhe de forma controlada. A abdutora reforça o controle lateral do quadril para o deslocamento em quadra. Se estiver dolorido após domingo, reduza cargas e/ou pule o último acessório.",
    exercises: [
      { id: "afundo", name: "Afundo reverso", sets: 2, reps: "6–8/lado", category: "Unilateral", equipment: "Peso corporal; halteres leves opcionais", hint: "Segunda após o tênis: faça curto, controlado e com apoio se necessário." },
      { id: "flexora", name: "Cadeira flexora sentada", sets: 2, reps: "8–10", category: "Força", equipment: "Matrix flexora/extensora · foto 2 (modo flexora)", hint: "Confira a conversão de extensora para flexora e a regulagem dos apoios antes de começar." },
      { id: "abdutora", name: "Cadeira abdutora", sets: 2, reps: "10–12", category: "Quadril lateral", equipment: "Matrix adutora/abdutora · foto 3 (modo abdutora)", hint: "Abra com controle e sem forçar amplitude; faça com carga leve se ainda estiver cansado do tênis de domingo." },
      { id: "pallof", name: "Pallof press na polia", sets: 2, reps: "10/lado", category: "Core", equipment: "Polia na altura do peito + pegador", hint: "Sem girar o tronco; expire ao afastar as mãos do peito." },
      { id: "deadbug", name: "Dead bug", sets: 1, reps: "8/lado", category: "Core", equipment: "Colchonete", hint: "Lombar estável no solo; movimento lento." },
    ],
  },
  E: {
    id: "E", name: "Core · estabilidade lateral", subtitle: "Antirrotação, quadril e controle do tronco", focus: "CORE + DESLOCAMENTO",
    note: "Treino extra apenas quando não houver tênis na quinta. A ponte de glúteos complementa o controle lombopélvico sem carga externa. Use esforço leve a moderado (6/10), sem falha nem pernas pesadas para o leg press de sexta. Ajuste os modos da máquina Matrix com orientação.",
    exercises: [
      { id: "suitcase", name: "Caminhada unilateral com halter (suitcase carry)", sets: 2, reps: "30–40 s/lado", category: "Core lateral", equipment: "Um halter + corredor livre", hint: "Tronco ereto, sem inclinar para compensar; não faça se estiver tonto." },
      { id: "pallof", name: "Pallof press na polia", sets: 2, reps: "8/lado", category: "Antirrotação", equipment: "Polia na altura do peito + pegador", hint: "Versão parada e controlada; substitui a versão com passo lateral para facilitar a execução correta." },
      { id: "abdutora", name: "Cadeira abdutora", sets: 2, reps: "10–12", category: "Estabilidade de quadril", equipment: "Matrix adutora/abdutora · foto 3 (modo abdutora)", hint: "Abra as pernas contra resistência leve, sem embalar nem forçar a amplitude." },
      { id: "adutora", name: "Cadeira adutora", sets: 2, reps: "10–12", category: "Força dos adutores", equipment: "Matrix adutora/abdutora · foto 3 (modo adutora)", hint: "Feche as pernas com controle; comece com abertura confortável e carga leve." },
      { id: "birddog", name: "Bird dog controlado", sets: 1, reps: "8/lado", category: "Controle lombopélvico", equipment: "Colchonete", hint: "Braço e perna opostos, coluna neutra e sem arquear a lombar." },
      { id: "ponte", name: "Ponte de glúteos no solo", sets: 2, reps: "10–12", category: "Quadril + core", equipment: "Colchonete", hint: "Empurre o chão com os pés, contraia os glúteos ao subir e evite arquear a lombar. Movimento sem carga, controle antes de amplitude." },
    ],
  },
};

export const TENNIS_SESSION_TYPES = [
  { id: "treino", label: "Treino" },
  { id: "partida", label: "Partida" },
  { id: "bate_bola", label: "Bate-bola" },
] as const;
export const TENNIS_FOCUS_OPTIONS = [
  { id: "saque", label: "Saque" },
  { id: "direita", label: "Direita" },
  { id: "esquerda", label: "Esquerda" },
  { id: "deslocamento", label: "Deslocamento" },
  { id: "consistencia", label: "Consistência" },
  { id: "tatico", label: "Jogo tático" },
] as const;
export type MobilityId = "PRE" | "TENNIS" | "FLOW";
export type MobilityExercise = { id: string; name: string; seconds: number; focus: string; tip: string };
export type MobilityRoutine = { id: MobilityId; name: string; when: string; goal: string; total: number; exercises: MobilityExercise[] };
export const MOBILITY_ROUTINES: Record<MobilityId, MobilityRoutine> = {
  PRE: {
    id: "PRE", name: "Antes da musculação", when: "5 min · antes das séries", goal: "Acordar tornozelos, quadril e tronco sem cansar.", total: 300,
    exercises: [
      { id: "marcha", name: "Marcha rápida / bicicleta leve", seconds: 40, focus: "Ativação", tip: "Ritmo progressivo, sem fadigar." },
      { id: "tornozelo", name: "Joelho à parede", seconds: 50, focus: "Tornozelo", tip: "Alterne os lados; leve o joelho à frente sem levantar o calcanhar." },
      { id: "adutor", name: "Rock-back de adutores", seconds: 50, focus: "Abertura das pernas", tip: "De quatro apoios, uma perna estendida para o lado; leve o quadril para trás, lentamente." },
      { id: "noventa", name: "Trocas 90/90 de quadril", seconds: 50, focus: "Quadril", tip: "Sente-se com joelhos dobrados; troque de lado com controle, apoiando as mãos se precisar." },
      { id: "agacha", name: "Agachamento assistido", seconds: 60, focus: "Seu foco principal", tip: "Segure numa barra fixa; desça só até uma amplitude confortável, suba e repita. Calcanhares no chão." },
      { id: "toracica", name: "Rotação torácica em pé", seconds: 50, focus: "Tronco / saque", tip: "Quadris estáveis; gire o peito para ambos os lados sem compensar na lombar." },
    ],
  },
  TENNIS: {
    id: "TENNIS", name: "Antes do tênis", when: "6 min · antes de bater bola", goal: "Preparar deslocamento lateral, rotação e sequência do saque.", total: 360,
    exercises: [
      { id: "corrida", name: "Passos progressivos e deslocamento leve", seconds: 50, focus: "Ativação", tip: "Aumente aos poucos a velocidade, sem sprint inicial." },
      { id: "tornozelo", name: "Joelho à parede / pulsos de tornozelo", seconds: 45, focus: "Flexão dos joelhos", tip: "Faça os dois lados, com o calcanhar apoiado." },
      { id: "lateral", name: "Afundo lateral curto alternado", seconds: 60, focus: "Abrir as pernas", tip: "Desça somente até onde sustenta o movimento sem perder o alinhamento." },
      { id: "balanco", name: "Balanços de perna controlados", seconds: 50, focus: "Quadril", tip: "Para frente e para os lados; apoie-se se necessário." },
      { id: "toracica", name: "Rotação de tronco com braços abertos", seconds: 50, focus: "Rotação", tip: "Movimento livre e fluido, sem torcer a lombar ao limite." },
      { id: "trofeu", name: "Trophy position sem bola, lentamente", seconds: 55, focus: "Saque", tip: "Ensaiar flexão confortável de joelhos e extensão do tronco sem arquear demais a lombar." },
      { id: "split", name: "Passos laterais + split-step suave", seconds: 50, focus: "Movimento em quadra", tip: "Pés ativos, amplitude confortável, pare se sentir dor." },
    ],
  },
  FLOW: {
    id: "FLOW", name: "Ganhar amplitude", when: "8 min · recuperação / em casa", goal: "Ganhar tolerância e controle nas amplitudes que limitam agachar e alcançar bolas laterais.", total: 480,
    exercises: [
      { id: "panturrilha", name: "Alongamento de panturrilha na parede", seconds: 60, focus: "Tornozelos", tip: "30 s de cada lado, sem dor." },
      { id: "flexor", name: "Alongamento de flexor do quadril", seconds: 60, focus: "Quadril", tip: "30 s por lado em meio-ajoelhado; contraia o glúteo, sem arquear a lombar." },
      { id: "adutor", name: "Rock-back de adutores", seconds: 60, focus: "Abertura das pernas", tip: "Movimento suave, 30 s por lado." },
      { id: "noventa", name: "90/90 com pausa controlada", seconds: 60, focus: "Rotação de quadril", tip: "Alternar o lado e sustentar alguns segundos, sem forçar os joelhos." },
      { id: "agacha", name: "Agachamento assistido com pequenas pausas", seconds: 60, focus: "Agachamento", tip: "Segure num suporte firme, explore a amplitude confortável e volte. Não force o fundo." },
      { id: "afundo", name: "Afundo lateral com apoio", seconds: 60, focus: "Adutores", tip: "Alterne os lados e mantenha a coluna neutra; controle vale mais que profundidade." },
      { id: "toracica", name: "Rotação torácica deitado de lado", seconds: 60, focus: "Coluna torácica", tip: "30 s para cada lado, com a lombar confortável." },
      { id: "trofeu", name: "Ensaio lento da trophy position", seconds: 60, focus: "Saque", tip: "Joelhos flexionam pouco a pouco; mantenha o movimento estável e natural." },
    ],
  },
};

