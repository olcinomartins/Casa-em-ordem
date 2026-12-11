import { createContext, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { openDB } from "idb";
import { getMicrosoftAccessToken, getMicrosoftAccountId } from "../onedrive";
import { download } from "../storage";
import { type PersonalData } from "./domain";
import { civilDate, validatePersonal } from "./logic";
import { PersonalCloud } from "./cloud";
import { PersonalRepository, type CacheState } from "./repository";
interface PersonalContextValue { data: PersonalData; update: (fn: (draft: PersonalData) => void) => Promise<void>; saving: boolean }
const Context = createContext<PersonalContextValue | null>(null);
export function usePersonal() { const value = useContext(Context); if (!value) throw new Error("Área pessoal indisponível."); return value; }
const database = () => openDB("casa-em-ordem-pessoal", 1, { upgrade(db) { db.createObjectStore("accounts"); } });
export function PersonalProvider({ owner, children }: { owner: string; children: ReactNode }) {
  const [tick, setTick] = useState(0);
  const [savingCount, setSavingCount] = useState(0);
  const saving = savingCount > 0;
  const active = useRef(true);
  const [message, setMessage] = useState("");
  const [ready, setReady] = useState(false);
  const repo = useMemo(() => {
    const ensureAccount = () => { if (getMicrosoftAccountId() !== owner) throw new Error("A conta Microsoft mudou. Entre novamente para acessar seus dados pessoais."); };
    const cloud = new PersonalCloud(owner, async () => { ensureAccount(); const token = await getMicrosoftAccessToken(); ensureAccount(); return token; });
    return new PersonalRepository(owner, {
      async read() { const db = await database(); try { return await db.get("accounts", owner) as CacheState | undefined; } finally { db.close(); } },
      async write(value) { const db = await database(); try { await db.put("accounts", structuredClone(value), owner); } finally { db.close(); } },
    }, cloud, () => { if (active.current) setTick(v => v + 1); });
  }, [owner]);
  useEffect(() => {
    let current = true; active.current = true; setReady(false); setMessage("");
    repo.open().then(() => { if (current) { setReady(true); setTick(v => v + 1); } }).catch(error => { if (current) setMessage(error.message); });
    return () => { current = false; active.current = false; };
  }, [repo]);
  const act = async (fn: () => Promise<unknown>) => {
    setSavingCount(v => v + 1); setMessage("");
    try { await fn(); setReady(Boolean(repo.state)); }
    catch (error) { setMessage((error as Error).message); throw error; }
    finally { setSavingCount(v => Math.max(0, v - 1)); setTick(v => v + 1); }
  };
  const exportData = () => { if (repo.state) download(`casa-pessoal-${civilDate()}.json`, JSON.stringify(repo.state.data, null, 2)); };
  const update = (fn: (draft: PersonalData) => void) => act(() => repo.update(fn));
  void tick;
  const state = ready ? repo.state : undefined;
  return <div className="personal-area">
    <section className="telion-sync-bar" aria-label="Sincronização pessoal">
      <div><small>{saving ? "Salvando…" : state?.pending ? "Salvo neste aparelho · envio pendente" : state ? repo.error ? "Cópia local · conexão pendente" : state.etag === null ? "Seu espaço está pronto" : "OneDrive pessoal atualizado" : (message || repo.error) ? "Não foi possível carregar seus dados" : "Carregando dados pessoais…"}</small></div>
      <button disabled={saving} onClick={() => void act(() => ready ? repo.sync() : repo.open()).catch(() => {})}>{!state && (message || repo.error) ? "Tentar novamente" : "Sincronizar"}</button>
    </section>
    {(message || repo.error) && <p className="personal-error" role="alert">{message || repo.error}</p>}
    <details className="telion-data-settings">
      <summary>Dados e sincronização</summary>
      <div className="personal-storage panel">
      <div><strong>Seu espaço pessoal</strong><small>Conta Microsoft atual · arquivo separado das finanças · America/Fortaleza</small></div>
      <div className="actions">
        <button disabled={!state || saving} onClick={exportData}>Exportar backup pessoal</button>
        <label className="personal-file-button">Restaurar backup<input type="file" accept="application/json,.json" disabled={!state || saving} onChange={async event => {
          const file = event.target.files?.[0]; event.target.value = ""; if (!file) return;
          try {
            if (file.size > 20 * 1024 * 1024) throw new Error("Backup acima de 20 MB.");
            const restored = validatePersonal(JSON.parse(await file.text()), owner);
            if (!confirm("Restaurar este backup substituirá os dados pessoais desta conta. Um backup da cópia atual será baixado antes. Continuar?")) return;
            const exported = state?.data; exportData(); await update(draft => {
              if (JSON.stringify(draft) !== JSON.stringify(exported)) throw new Error("A cópia local mudou em outra aba. Atualize e exporte um novo backup antes de restaurar.");
              Object.assign(draft, restored);
            });
          } catch (error) { setMessage((error as Error).message); }
        }}/></label>
        {state?.pending && <button disabled={saving} onClick={() => {
          if (!confirm("Baixar a versão do OneDrive e substituir a cópia pessoal deste aparelho? Seu backup local será exportado antes. As finanças não serão alteradas.")) return;
          const exported = state.data; exportData(); void act(() => repo.useRemote(exported)).catch(() => {});
        }}>Recuperar versão do OneDrive</button>}
      </div>
      <small>Os novos dados usam o espaço disponível no seu OneDrive. Não compartilhe o arquivo CasaEmOrdem-Pessoal-v1.json se quiser manter sua privacidade.</small>
      </div>
    </details>
    {state && <Context.Provider value={{ data: state.data, update, saving }}>{children}</Context.Provider>}
  </div>;
}
