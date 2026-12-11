import { useEffect, useState, type FormEvent } from "react";
import { usePersonal } from "./PersonalProvider";
import { WeekStrip } from "../WeekStrip";
import { civilDate, addDays } from "./logic";
import {
  type AgendaTask,
  type TaskWorkspace,
  taskWorkspaces,
} from "./taskDomain";
import {
  taskDoneOn,
  tasksForDate,
  toggleTaskDone,
  validateAgendaTasks,
} from "./taskLogic";
import { parseTaskList, taskIcs } from "./taskImport";
function blank(): AgendaTask {
  return {
    id: crypto.randomUUID(),
    title: "",
    notes: "",
    workspace: "personal",
    project: "",
    assignee: "",
    status: "todo",
    priority: 2,
  };
}
function saveFile(name: string, text: string, type: string) {
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function TaskEditor({
  task,
  tasks,
  onSave,
  onCancel,
}: {
  task: AgendaTask;
  tasks: AgendaTask[];
  onSave: (t: AgendaTask) => void;
  onCancel: () => void;
}) {
  const [t, set] = useState(task);
  const patch = (value: Partial<AgendaTask>) => set({ ...t, ...value });
  function submit(e: FormEvent) {
    e.preventDefault();
    onSave(t);
  }
  return (
    <form className="personal-form telion-editor-grid" onSubmit={submit}>
      <label>
        Tarefa
        <input
          required
          value={t.title}
          onChange={(e) => patch({ title: e.target.value })}
        />
      </label>
      <label>
        Espaço
        <select
          value={t.workspace}
          onChange={(e) =>
            patch({ workspace: e.target.value as TaskWorkspace })
          }
        >
          {Object.entries(taskWorkspaces).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </label>
      <label>
        Projeto / contexto
        <input
          value={t.project}
          onChange={(e) => patch({ project: e.target.value })}
        />
      </label>
      <label>
        Dono informado (etiqueta)
        <input
          value={t.assignee}
          onChange={(e) => patch({ assignee: e.target.value })}
        />
      </label>
      <label>
        Data planejada
        <input
          type="date"
          value={t.scheduledDate || ""}
          onChange={(e) =>
            patch({ scheduledDate: e.target.value || undefined })
          }
        />
      </label>
      <label>
        Horário
        <input
          type="time"
          value={t.time || ""}
          onChange={(e) => patch({ time: e.target.value || undefined })}
        />
      </label>
      <label>
        Até
        <input
          type="time"
          value={t.endTime || ""}
          onChange={(e) => patch({ endTime: e.target.value || undefined })}
        />
      </label>
      <label>
        Prazo (independente do planejamento)
        <input
          type="date"
          value={t.dueDate || ""}
          onChange={(e) => patch({ dueDate: e.target.value || undefined })}
        />
      </label>
      <label>
        Prazo incerto
        <input
          value={t.dueNote || ""}
          onChange={(e) => patch({ dueNote: e.target.value })}
        />
      </label>
      <label>
        Estado
        <select
          value={t.status}
          onChange={(e) =>
            patch({ status: e.target.value as AgendaTask["status"] })
          }
        >
          {["todo", "doing", "waiting", "done"].map((s, i) => (
            <option key={s} value={s} disabled={!!t.recurrence && s === "done"}>
              {["A fazer", "Em andamento", "Aguardando", "Concluída"][i]}
            </option>
          ))}
        </select>
      </label>
      <label>
        Prioridade
        <select
          value={t.priority}
          onChange={(e) =>
            patch({ priority: Number(e.target.value) as 1 | 2 | 3 })
          }
        >
          <option value="1">Alta</option>
          <option value="2">Média</option>
          <option value="3">Baixa</option>
        </select>
      </label>
      <label>
        Dependências
        <select
          multiple
          value={t.blockedBy || []}
          onChange={(e) =>
            patch({
              blockedBy: Array.from(e.target.selectedOptions, (o) => o.value),
            })
          }
        >
          {tasks
            .filter((a) => a.id !== t.id)
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.title}
              </option>
            ))}
        </select>
      </label>
      <label>
        Notas e pendências
        <textarea
          value={t.notes}
          onChange={(e) => patch({ notes: e.target.value })}
        />
      </label>
      <p>
        Em séries recorrentes, conclua cada dia na lista; as conclusões
        anteriores são preservadas.
      </p>
      <label>
        Recorrência
        <select
          value={t.recurrence?.kind || ""}
          onChange={(e) =>
            patch({
              status: e.target.value && t.status === "done" ? "todo" : t.status,
              recurrence: e.target.value
                ? {
                    kind: e.target.value as "weekly" | "interval",
                    start: t.scheduledDate || civilDate(),
                    weekdays: [1],
                    intervalDays: 21,
                  }
                : undefined,
            })
          }
        >
          <option value="">Sem recorrência</option>
          <option value="weekly">Semanal</option>
          <option value="interval">Intervalo em dias</option>
        </select>
      </label>
      {t.recurrence && (
        <>
          <label>
            Início
            <input
              type="date"
              required
              value={t.recurrence.start}
              onChange={(e) =>
                patch({
                  recurrence: { ...t.recurrence!, start: e.target.value },
                })
              }
            />
          </label>
          <label>
            Fim opcional
            <input
              type="date"
              value={t.recurrence.end || ""}
              onChange={(e) =>
                patch({
                  recurrence: {
                    ...t.recurrence!,
                    end: e.target.value || undefined,
                  },
                })
              }
            />
          </label>
          {t.recurrence.kind === "interval" ? (
            <label>
              A cada quantos dias
              <input
                type="number"
                min="1"
                value={t.recurrence.intervalDays}
                onChange={(e) =>
                  patch({
                    recurrence: {
                      ...t.recurrence!,
                      intervalDays: Number(e.target.value),
                    },
                  })
                }
              />
            </label>
          ) : (
            <label>
              Dias da semana
              <select
                multiple
                value={t.recurrence.weekdays.map(String)}
                onChange={(e) =>
                  patch({
                    recurrence: {
                      ...t.recurrence!,
                      weekdays: Array.from(e.target.selectedOptions, (o) =>
                        Number(o.value),
                      ),
                    },
                  })
                }
              >
                {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map(
                  (d, i) => (
                    <option key={d} value={i}>
                      {d}
                    </option>
                  ),
                )}
              </select>
            </label>
          )}
        </>
      )}
      <div className="actions">
        <button type="submit">Salvar tarefa</button>
        <button type="button" onClick={onCancel}>
          Cancelar
        </button>
      </div>
    </form>
  );
}
export function AgendaPage({
  date: initialDate,
  onDateChange,
}: {
  date?: string;
  onDateChange?: (date: string) => void;
}) {
  const { data, update, saving } = usePersonal();
  const tasks = data.tasks || [];
  const [date, setDate] = useState(initialDate || civilDate()),
    [month, setMonth] = useState((initialDate || civilDate()).slice(0, 7)),
    [workspace, setWorkspace] = useState<TaskWorkspace | "all">("all"),
    [editor, setEditor] = useState<AgendaTask | null>(null),
    [editorTarget, setEditorTarget] = useState<"saved" | "preview">("saved"),
    [error, setError] = useState(""),
    [input, setInput] = useState(""),
    [preview, setPreview] = useState<AgendaTask[] | null>(null),
    [selected, setSelected] = useState<string[]>([]),
    [review, setReview] = useState<"day" | "week">("day");
  useEffect(() => {
    if (initialDate) {
      setDate(initialDate);
      setMonth(initialDate.slice(0, 7));
    }
  }, [initialDate]);
  useEffect(() => {
    if (!editor) return;
    const frame = requestAnimationFrame(() => {
      document.getElementById("agenda-task-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
      document.querySelector<HTMLInputElement>("#agenda-task-editor input")?.focus({ preventScroll: true });
    });
    return () => cancelAnimationFrame(frame);
  }, [editor?.id, editorTarget]);
  function chooseDate(value: string) {
    setDate(value);
    setMonth(value.slice(0, 7));
    onDateChange?.(value);
  }
  const filtered = tasks.filter(
    (t) => workspace === "all" || t.workspace === workspace,
  );
  const active = filtered.filter((t) => !t.archived);
  const visible = tasksForDate(
    tasks,
    date,
    workspace === "all" ? undefined : workspace,
  );
  const backlog = active.filter(
    (t) =>
      !t.recurrence &&
      t.status !== "done" &&
      (!t.scheduledDate || t.scheduledDate < date),
  );
  async function act(fn: () => Promise<void>) {
    setError("");
    try {
      await fn();
    } catch (e) {
      setError((e as Error).message);
    }
  }
  async function persist(t: AgendaTask) {
    if (preview && editorTarget === "preview") {
      setPreview(preview.map((a) => (a.id === t.id ? t : a)));
      setEditor(null);
      return;
    }
    await act(async () => {
      await update((d) => {
        const all = [...(d.tasks || []).filter((a) => a.id !== t.id), t];
        if (t.status === "done" && t.blockedBy?.length)
          toggleTaskDone(
            all.map((a) => (a.id === t.id ? { ...a, status: "todo" } : a)),
            t.id,
            date,
          );
        d.tasks = validateAgendaTasks(all);
      });
      setEditor(null);
    });
  }
  const exportIds = new Set(selected);
  function includeDependencies(id: string) {
    const t = tasks.find((a) => a.id === id);
    for (const dep of t?.blockedBy || [])
      if (!exportIds.has(dep)) {
        exportIds.add(dep);
        includeDependencies(dep);
      }
  }
  selected.forEach(includeDependencies);
  const exportTasks = tasks.filter((t) => exportIds.has(t.id));
  const first = month + "-01";
  const count = new Date(
    Number(month.slice(0, 4)),
    Number(month.slice(5)),
    0,
  ).getDate();
  function row(t: AgendaTask) {
    const done = taskDoneOn(t, date);
    return (
      <article className="telion-task-card personal-occurrence" key={t.id}>
        <div className="telion-task-heading">
          <label className="personal-check">
            <input
              type="checkbox"
              checked={done}
              disabled={saving}
              aria-label={`Concluir ${t.title}`}
              onChange={() =>
                void act(() =>
                  update((d) => {
                    d.tasks = toggleTaskDone(d.tasks || [], t.id, date);
                  }),
                )
              }
            />
            <strong>{t.title}</strong>
          </label>
          <span className="muted">
            {t.time || "Sem horário"}
            {t.endTime && ` – ${t.endTime}`}
          </span>
        </div>
        <p className="muted">
          {taskWorkspaces[t.workspace]}
          {t.project && ` · ${t.project}`} ·{" "}
          {
            ["", "Alta prioridade", "Prioridade média", "Baixa prioridade"][
              t.priority
            ]
          }{" "}
          ·{" "}
          {
            {
              todo: "A fazer",
              doing: "Em andamento",
              waiting: "Aguardando",
              done: "Concluída",
            }[t.status]
          }
        </p>
        {(t.dueDate || t.dueNote) && (
          <p>
            Prazo: {t.dueDate || t.dueNote}
            {t.dueDate && t.dueNote && ` · ${t.dueNote}`}
          </p>
        )}
        {t.notes && <p>{t.notes}</p>}
        {!!t.blockedBy?.length && (
          <p className="muted">
            Depende de:{" "}
            {t.blockedBy
              .map((id) => tasks.find((a) => a.id === id)?.title || id)
              .join("; ")}
          </p>
        )}
        <div className="actions">
          <button
            onClick={() => {
              setEditorTarget("saved");
              setEditor(t);
            }}
          >
            Editar
          </button>
          <details className="panel">
            <summary>Mais opções</summary>
            {t.assignee && <p>Responsável informado: {t.assignee}</p>}
            <label className="personal-check">
              <input
                type="checkbox"
                checked={selected.includes(t.id)}
                onChange={(e) =>
                  setSelected(
                    e.target.checked
                      ? [...selected, t.id]
                      : selected.filter((id) => id !== t.id),
                  )
                }
              />
              Incluir na exportação
            </label>
            <div className="actions">
              <button
                disabled={saving}
                onClick={() =>
                  void act(() =>
                    update((d) => {
                      d.tasks = (d.tasks || []).map((a) =>
                        a.id === t.id ? { ...a, archived: !a.archived } : a,
                      );
                    }),
                  )
                }
              >
                {t.archived ? "Restaurar" : "Arquivar"}
              </button>
              <button
                disabled={saving}
                onClick={() => {
                  if (confirm("Excluir esta tarefa?"))
                    void act(() =>
                      update((d) => {
                        if (
                          (d.tasks || []).some((a) =>
                            a.blockedBy?.includes(t.id),
                          )
                        )
                          throw new Error(
                            "Remova as referências a esta dependência antes de excluir.",
                          );
                        d.tasks = (d.tasks || []).filter((a) => a.id !== t.id);
                      }),
                    );
                }}
              >
                Excluir tarefa
              </button>
            </div>
          </details>
        </div>
      </article>
    );
  }
  return (
    <section className="personal-page">
      <header className="telion-page-intro">
        <div>
          <p className="telion-eyebrow">Tempo para o que importa</p>
          <h2>Agenda</h2>
          <p>Organize seus compromissos e escolha o próximo passo.</p>
        </div>
        <button
          className="primary"
          onClick={() => {
            setEditorTarget("saved");
            setEditor({ ...blank(), scheduledDate: date });
          }}
        >
          Nova tarefa
        </button>
      </header>
      {error && (
        <p className="personal-error" role="alert">
          {error}
        </p>
      )}
      <WeekStrip
        date={date}
        onChange={chooseDate}
        today={civilDate()}
        counts={(day) =>
          tasksForDate(tasks, day, workspace === "all" ? undefined : workspace)
            .length
        }
        title="Sua semana"
      />
      <div className="actions">
        <label>
          Espaço
          <select
            value={workspace}
            onChange={(e) =>
              setWorkspace(e.target.value as TaskWorkspace | "all")
            }
          >
            <option value="all">Todos os espaços</option>
            {Object.entries(taskWorkspaces).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label>
          Ir para uma data
          <input
            type="date"
            value={date}
            onChange={(e) => {
              if (e.target.value) chooseDate(e.target.value);
            }}
          />
        </label>
      </div>
      {editor && (
        <section className="panel" id="agenda-task-editor">
          <h3>
            {editorTarget === "preview"
              ? "Revisar tarefa da importação"
              : "Detalhes da tarefa"}
          </h3>
          <TaskEditor
            key={`${editorTarget}:${editor.id}`}
            task={editor}
            tasks={editorTarget === "preview" ? preview || [] : tasks}
            onSave={(t) => void persist(t)}
            onCancel={() => setEditor(null)}
          />
        </section>
      )}
      <section className="panel">
        <div className="telion-section-heading">
          <div>
            <p className="telion-eyebrow">Plano diário</p>
            <h3>
              {new Date(date + "T12:00:00").toLocaleDateString("pt-BR", {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </h3>
          </div>
          <span className="muted">
            {visible.filter((t) => taskDoneOn(t, date)).length} de{" "}
            {visible.length} concluídas
          </span>
        </div>
        {visible.length ? (
          visible.map(row)
        ) : (
          <div className="telion-empty">
            <h4>Um dia em aberto</h4>
            <p>Adicione uma tarefa ou escolha outro dia da semana.</p>
          </div>
        )}
      </section>
      <details className="panel">
        <summary>Sem data e atrasadas · {backlog.length}</summary>
        {backlog.length ? (
          backlog.map(row)
        ) : (
          <p className="muted">Nenhuma pendência por aqui.</p>
        )}
      </details>
      <details className="panel">
        <summary>Calendário mensal</summary>
        <div className="actions">
          <button onClick={() => setMonth(addDays(first, -1).slice(0, 7))}>
            Mês anterior
          </button>
          <strong>{month}</strong>
          <button onClick={() => setMonth(addDays(first, 32).slice(0, 7))}>
            Próximo mês
          </button>
        </div>
        <div className="personal-calendar">
          {["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"].map((d) => (
            <strong key={d}>{d}</strong>
          ))}
          {Array.from(
            { length: new Date(first + "T12:00:00Z").getUTCDay() },
            (_, i) => (
              <span key={"offset" + i} />
            ),
          )}
          {Array.from({ length: count }, (_, i) => {
            const d = `${month}-${String(i + 1).padStart(2, "0")}`;
            const n = tasksForDate(
              tasks,
              d,
              workspace === "all" ? undefined : workspace,
            ).length;
            return (
              <button
                key={d}
                aria-pressed={d === date}
                onClick={() => chooseDate(d)}
              >
                {i + 1} · {n}
              </button>
            );
          })}
        </div>
      </details>
      <details className="panel">
        <summary>Revisão diária e semanal</summary>
        <select
          value={review}
          onChange={(e) => setReview(e.target.value as "day" | "week")}
        >
          <option value="day">Diária</option>
          <option value="week">Próximos 7 dias</option>
        </select>
        <p>
          Conferir prioridades, pendências, donos e próximos passos. Prazo não
          altera a data planejada.
        </p>
        {active
          .filter((t) =>
            review === "day"
              ? !!t.dueDate && t.dueDate <= date
              : (!!t.dueDate && t.dueDate <= addDays(date, 6)) ||
                Array.from(
                  { length: 7 },
                  (_, i) => tasksForDate([t], addDays(date, i)).length,
                ).some(Boolean),
          )
          .map(row)}
      </details>
      <details className="panel">
        <summary>
          Arquivadas ({filtered.filter((t) => t.archived).length})
        </summary>
        {filtered.filter((t) => t.archived).map(row)}
      </details>
      <details className="panel">
        <summary>Importar lista ou JSON com revisão</summary>
        <p>
          A prévia não salva tarefas. Revise datas, donos, dependências e
          propostas de recorrência. Confirmar acrescenta apenas itens novos pela
          origem ou identificador.
        </p>
        <textarea
          aria-label="Texto ou JSON da agenda"
          value={input}
          onChange={(e) => setInput(e.target.value)}
        />
        <input
          type="file"
          accept=".txt,.json,text/plain,application/json"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            e.target.value = "";
            if (!f) return;
            try {
              if (f.size > 20 * 1024 * 1024)
                throw new Error("Arquivo acima de 20 MB.");
              setInput(await f.text());
            } catch (reason) {
              setError((reason as Error).message);
            }
          }}
        />
        <button
          onClick={() => {
            try {
              setPreview(parseTaskList(input));
              setError("");
            } catch (e) {
              setError((e as Error).message);
            }
          }}
        >
          Preparar prévia
        </button>
        {preview && (
          <>
            <p>{preview.length} tarefas na prévia</p>
            {preview.map((t) => (
              <article className="personal-occurrence" key={t.id}>
                <strong>{t.title}</strong>
                <p>
                  {taskWorkspaces[t.workspace]} ·{" "}
                  {t.scheduledDate || "Sem data"} {t.time} ·{" "}
                  {t.dueDate || t.dueNote || "Sem prazo"}
                </p>
                <p>{t.notes}</p>
                <button
                  onClick={() => {
                    setEditorTarget("preview");
                    setEditor(t);
                  }}
                >
                  Editar prévia
                </button>
                <button
                  onClick={() =>
                    setPreview(preview.filter((a) => a.id !== t.id))
                  }
                >
                  Remover da prévia
                </button>
              </article>
            ))}
            <button
              disabled={saving}
              onClick={() =>
                void act(async () => {
                  const checked = validateAgendaTasks(preview);
                  await update((d) => {
                    const existing = d.tasks || [];
                    const ids = new Map(
                      checked.map((t) => [
                        t.id,
                        existing.find(
                          (a) =>
                            a.id === t.id ||
                            (t.sourceKey && a.sourceKey === t.sourceKey),
                        )?.id || t.id,
                      ]),
                    );
                    d.tasks = validateAgendaTasks([
                      ...existing,
                      ...checked
                        .filter(
                          (t) => !existing.some((a) => a.id === ids.get(t.id)),
                        )
                        .map((t) => ({
                          ...t,
                          blockedBy: t.blockedBy?.map(
                            (id) => ids.get(id) || id,
                          ),
                        })),
                    ]);
                  });
                  setPreview(null);
                  setEditor(null);
                })
              }
            >
              Confirmar importação
            </button>
            <button
              onClick={() => {
                setPreview(null);
                setEditor(null);
              }}
            >
              Descartar prévia
            </button>
          </>
        )}
      </details>
      <details className="panel">
        <summary>
          Exportar agenda · {exportTasks.length} tarefas selecionadas
        </summary>
        <div className="actions">
          <button
            disabled={!exportTasks.length}
            onClick={() =>
              saveFile(
                "agenda-selecionada.json",
                JSON.stringify(exportTasks, null, 2),
                "application/json",
              )
            }
          >
            Exportar JSON ({exportTasks.length})
          </button>
          <button
            disabled={!exportTasks.length}
            onClick={() =>
              saveFile(
                "agenda-selecionada.ics",
                taskIcs(exportTasks),
                "text/calendar",
              )
            }
          >
            Exportar calendário ICS
          </button>
        </div>
        <p>
          ICS inclui somente tarefas com data ou recorrência; importar no
          calendário externo é uma ação manual. JSON preserva os campos
          selecionados e inclui as dependências necessárias para permitir
          reimportação.
        </p>
      </details>
    </section>
  );
}
