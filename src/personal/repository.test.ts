import { afterEach, describe, expect, it, vi } from "vitest";
import { PersonalRepository, type CacheState } from "./repository";
import { emptyPersonal } from "./domain";
const setup = (initial?: CacheState) => {
  let saved = initial ? structuredClone(initial) : undefined;
  const cache = { read: vi.fn(async () => saved && structuredClone(saved)), write: vi.fn(async (s: CacheState) => { saved = structuredClone(s); }) };
  const cloud = { load: vi.fn(async (): Promise<{data: ReturnType<typeof emptyPersonal>;etag:string}|null> => null), save: vi.fn(async () => "v2") };
  return { cache, cloud, repo: new PersonalRepository("a", cache, cloud), saved: () => saved };
};
describe("repositório pessoal", () => {
  it("retoma envio pendente ao reabrir quando a versão remota continua igual", async () => {
    const pending = emptyPersonal("a"); pending.categories.push("Ainda local");
    const {repo,cloud,saved} = setup({data:pending,etag:"v1",pending:true});
    cloud.load.mockResolvedValue({data:emptyPersonal("a"),etag:"v1"});
    await repo.open();
    await vi.waitFor(()=>expect(cloud.save).toHaveBeenCalledWith(pending,"v1"));
    await vi.waitFor(()=>expect(saved()?.pending).toBe(false));
    expect(saved()?.data.categories).toContain("Ainda local");
  });
  afterEach(() => vi.unstubAllGlobals());
  it("salva nova série localmente enquanto envio anterior está lento", async () => {
    const {repo,cloud,saved} = setup(); await repo.open();
    let release!: () => void;
    cloud.save.mockImplementationOnce(async () => { await new Promise<void>(r => { release = r; }); return "v1"; });
    const first = repo.update(d => { d.categories.push("Primeira série"); });
    await vi.waitFor(() => expect(release).toBeTypeOf("function"));
    const second = repo.update(d => { d.categories.push("Segunda série"); });
    try {
      await vi.waitFor(() => expect(saved()?.data.categories).toContain("Segunda série"), {timeout: 100});
      expect(saved()?.pending).toBe(true);
    } finally { release(); await first; await second; }
    await repo.sync();
    expect(saved()?.data.categories).toEqual(expect.arrayContaining(["Primeira série", "Segunda série"]));
    expect(saved()?.pending).toBe(false);
  });
  it("salva cache pendente antes da rede e confirma somente após sucesso", async () => {
    const {repo, cloud, saved} = setup(); await repo.open();
    cloud.save.mockImplementation(async () => { expect(saved()?.pending).toBe(true); return "v1"; });
    await repo.update(d => { d.categories.push("Nova"); });
    await repo.sync();
    expect(saved()?.pending).toBe(false); expect(saved()?.etag).toBe("v1");
  });
  it("recupera pendência após erro e reabertura sem descartar os dados", async () => {
    const {repo, cloud, cache, saved} = setup(); await repo.open();
    cloud.save.mockRejectedValue(new Error("offline"));
    await expect(repo.update(d => { d.categories.push("Local"); })).resolves.toBeUndefined();
    await expect(repo.sync()).rejects.toThrow("offline");
    expect(repo.error).toBe("offline");
    expect(saved()?.pending).toBe(true);
    cloud.load.mockResolvedValue({ data: emptyPersonal("a"), etag: "different" });
    const reopened = new PersonalRepository("a", cache, cloud); await reopened.open();
    expect(reopened.state?.data.categories).toContain("Local"); expect(reopened.state?.pending).toBe(true);
    expect(reopened.error).toContain("outro aparelho");
  });
  it("serializa alterações sem perder inclusões consecutivas", async () => {
    const {repo} = setup(); await repo.open();
    await Promise.all([repo.update(d => { d.categories.push("Um"); }), repo.update(d => { d.categories.push("Dois"); })]);
    expect(repo.state?.data.categories).toEqual(expect.arrayContaining(["Um", "Dois"]));
    expect(repo.state?.data.revision).toBe(2);
  });
  it("falha local não é anunciada como salva", async () => {
    const {repo,cache,cloud} = setup(); await repo.open();
    cache.write.mockRejectedValue(new Error("quota"));
    await expect(repo.update(d => { d.categories.push("Perdida"); })).rejects.toThrow("quota");
    expect(cloud.save).not.toHaveBeenCalled(); expect(repo.state?.data.categories).not.toContain("Perdida");
  });
  it("não abre cache pertencente a outra conta", async () => {
    const {repo} = setup({ data: emptyPersonal("b"), etag: "v1", pending: true });
    await expect(repo.open()).rejects.toThrow();
  });
  it("sem cache, falha remota bloqueia criação sobre versão desconhecida", async () => {
    const {repo,cloud} = setup(); cloud.load.mockRejectedValue(new Error("403"));
    await expect(repo.open()).rejects.toThrow("403");
    await expect(repo.update(() => {})).rejects.toThrow(); expect(cloud.save).not.toHaveBeenCalled();
  });
  it("carregamentos e edições compartilham fila sem resposta antiga apagar cadastro", async () => {
    const {repo,cloud} = setup();
    let release!: () => void;
    cloud.load.mockImplementationOnce(async () => { await new Promise<void>(r => { release = r; }); return null; });
    const opening = repo.open();
    await vi.waitFor(() => expect(release).toBeTypeOf("function"));
    const edit = repo.update(d => { d.categories.push("Durante abertura"); });
    release(); await opening; await edit;
    expect(repo.state?.data.categories).toContain("Durante abertura");
  });
  it("abas coordenam escrita e adotam o cache mais recente antes de editar", async () => {
    const queues = new Map<string, Promise<unknown>>();
    vi.stubGlobal("navigator", { locks: { request: (name: string, fn: () => Promise<unknown>) => { const next = (queues.get(name) ?? Promise.resolve()).then(fn); queues.set(name, next.catch(() => {})); return next; } } });
    const {repo,cache,cloud,saved} = setup(); await repo.open();
    const other = new PersonalRepository("a",cache,cloud); await other.open();
    await Promise.all([repo.update(d => { d.categories.push("Aba A"); }), other.update(d => { d.categories.push("Aba B"); })]);
    await Promise.all([repo.sync(), other.sync()]);
    expect(saved()?.data.categories).toEqual(expect.arrayContaining(["Aba A","Aba B"]));
  });
  it("resposta perdida depois de salvar é reconhecida sem sobrescrever remoto", async () => {
    const data = emptyPersonal("a"); data.categories.push("Confirmado remotamente");
    const {repo,cloud,saved} = setup({data,etag:"old",pending:true});
    cloud.load.mockResolvedValue({data,etag:"new"}); await repo.open();
    expect(saved()?.pending).toBe(false); expect(saved()?.etag).toBe("new");
    expect(cloud.save).not.toHaveBeenCalled();
  });
  it("recuperação não descarta alterações de outra aba ausentes do backup exportado", async () => {
    const {repo,cloud,cache,saved} = setup(); await repo.open();
    const exported = structuredClone(repo.state!.data);
    const newer = structuredClone(exported); newer.categories.push("Outra aba"); newer.revision++;
    await cache.write({data:newer,etag:null,pending:true});
    cloud.load.mockResolvedValue({data:emptyPersonal("a"),etag:"remote"});
    await expect(repo.useRemote(exported)).rejects.toThrow("backup");
    expect(saved()?.data.categories).toContain("Outra aba");
  });
});
