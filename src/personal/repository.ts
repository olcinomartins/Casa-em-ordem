import { emptyPersonal, type PersonalData } from "./domain";
import { validatePersonal } from "./logic";
import { PersonalConflict } from "./cloud";
export interface CacheState { data: PersonalData; etag: string | null; pending: boolean }
export interface PersonalCache { read(): Promise<CacheState | undefined>; write(state: CacheState): Promise<void> }
export interface PersonalRemote { load(): Promise<{data: PersonalData; etag: string} | null>; save(data: PersonalData, etag: string | null): Promise<string> }
export class PersonalRepository {
  state?: CacheState;
  error = "";
  private localQueue: Promise<unknown> = Promise.resolve();
  private remoteQueue: Promise<unknown> = Promise.resolve();
  private sending?: Promise<void>;
  constructor(private owner: string, private cache: PersonalCache, private cloud: PersonalRemote, private changed: () => void = () => {}) {}
  private async lock<T>(kind: string, fn: () => Promise<T>): Promise<T> {
    if (typeof navigator !== "undefined" && navigator.locks) return await navigator.locks.request(`casa-pessoal:${this.owner}:${kind}`, fn);
    return fn();
  }
  private local<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.localQueue.then(() => this.lock("local", fn));
    this.localQueue = result.catch(() => {}); return result;
  }
  private remote<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.remoteQueue.then(() => this.lock("remote", fn));
    this.remoteQueue = result.catch(() => {}); return result;
  }
  private async latest() {
    const cached = await this.cache.read();
    if (cached) {
      validatePersonal(cached.data, this.owner);
      if ((cached.etag !== null && typeof cached.etag !== "string") || typeof cached.pending !== "boolean") throw new Error("Cache pessoal inválido. Recupere seu backup antes de continuar.");
      this.state = cached;
    }
    return this.state;
  }
  async open() {
    await this.remote(() => this.loadNow());
    if (this.state?.pending && !this.error) this.scheduleSync();
  }
  private async loadNow() {
    await this.local(() => this.latest());
    try {
      const remote = await this.cloud.load();
      // Releia o cache após a rede: outra edição pode ter sido salva durante o download.
      await this.local(async () => {
        const cached = await this.latest();
        if (cached?.pending) {
          if (remote && JSON.stringify(remote.data) === JSON.stringify(cached.data)) {
            const next = { data: remote.data, etag: remote.etag, pending: false };
            await this.cache.write(next); this.state = next; this.error = "";
          } else if ((remote?.etag ?? null) !== cached.etag) throw new PersonalConflict();
          else this.error = "";
        } else if (!remote && cached?.etag) {
          throw new Error("O arquivo pessoal não foi encontrado no OneDrive. Sua cópia local foi preservada; recupere o arquivo antes de sincronizar.");
        } else {
          const next = remote ? { data: remote.data, etag: remote.etag, pending: false } : { data: emptyPersonal(this.owner), etag: null, pending: false };
          await this.cache.write(next); this.state = next; this.error = "";
        }
      });
    } catch (error) { this.error = (error as Error).message; if (!this.state) throw error; }
    finally { this.changed(); }
  }
  async update(fn: (draft: PersonalData) => void): Promise<void> {
    if (!this.state) await this.remoteQueue;
    await this.local(async () => {
      const current = await this.latest();
      if (!current) throw new Error("Dados pessoais ainda não carregados.");
      const draft = structuredClone(current.data); fn(draft); draft.revision++;
      validatePersonal(draft, this.owner);
      const next = { ...current, data: draft, pending: true };
      await this.cache.write(next); this.state = next; this.changed();
    });
    // Confirme o formulário no commit local; rede nunca bloqueia o próximo registro.
    this.scheduleSync();
  }
  private scheduleSync() {
    if (this.sending) return;
    this.sending = this.sync().catch(() => {}).finally(() => {
      this.sending = undefined;
      if (this.state?.pending && !this.error) this.scheduleSync();
    });
  }
  sync() { return this.remote(async () => {
    try {
      let snapshot: CacheState | undefined = await this.local(async () => { const current = await this.latest(); return current && structuredClone(current); });
      if (!snapshot?.pending) { await this.loadNow(); return; }
      while (snapshot?.pending) {
        const sent: CacheState = snapshot;
        const etag = await this.cloud.save(sent.data, sent.etag);
        snapshot = await this.local(async (): Promise<CacheState> => {
          const current = await this.latest();
          if (!current) throw new Error("Cache pessoal indisponível.");
          // Confirme somente o snapshot enviado. Preserve qualquer edição nova.
          const next: CacheState = { ...current, etag, pending: JSON.stringify(current.data) !== JSON.stringify(sent.data) };
          await this.cache.write(next); this.state = next; this.error = ""; this.changed();
          return structuredClone(next);
        });
      }
    } catch (error) { this.error = (error as Error).message; this.changed(); throw error; }
  }); }
  useRemote(exported?: PersonalData) { return this.remote(async () => {
    const before = await this.local(async () => { const current = await this.latest(); return current && JSON.stringify(current.data); });
    if (exported && before !== JSON.stringify(exported)) throw new Error("A cópia local mudou em outra aba. Sincronize a tela e exporte um novo backup antes de recuperar.");
    const remote = await this.cloud.load();
    if (!remote) throw new Error("Arquivo pessoal não encontrado. A cópia local foi mantida.");
    await this.local(async () => {
      const current = await this.latest();
      if (JSON.stringify(current?.data) !== before) throw new Error("Novas alterações foram feitas durante a recuperação. Exporte novamente antes de continuar.");
      const next = { data: remote.data, etag: remote.etag, pending: false };
      await this.cache.write(next); this.state = next; this.error = ""; this.changed();
    });
  }); }
}
