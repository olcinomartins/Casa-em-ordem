import { describe, expect, it, vi } from "vitest";
import { PersonalCloud } from "./cloud";
import { emptyPersonal } from "./domain";
const metadata = { id: "item", eTag: "v1", "@microsoft.graph.downloadUrl": "https://download.example/file" };
describe("arquivo pessoal OneDrive", () => {
  it("baixa conteúdo sem expor token na URL temporária e verifica a versão", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json(metadata)).mockResolvedValueOnce(Response.json(emptyPersonal("owner"))).mockResolvedValueOnce(Response.json(metadata));
    const cloud = new PersonalCloud("owner", async () => "token", fetcher);
    const loaded = await cloud.load();
    expect(loaded?.data.owner).toBe("owner");
    expect(loaded?.etag).toBe("v1");
    expect(fetcher.mock.calls[1][1]?.headers).toBeUndefined();
  });
  it("403 nunca é tratado como arquivo novo", async () => {
    const cloud = new PersonalCloud("owner", async () => "token", vi.fn().mockResolvedValue(new Response(null, { status: 403 })));
    await expect(cloud.load()).rejects.toThrow("403");
  });
  it("404 representa ausência confirmada", async () => {
    const cloud = new PersonalCloud("owner", async () => "token", vi.fn().mockResolvedValue(new Response(null, { status: 404 })));
    expect(await cloud.load()).toBeNull();
  });
  it("não aceita conteúdo de outra conta", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json(metadata)).mockResolvedValueOnce(Response.json(emptyPersonal("other")));
    await expect(new PersonalCloud("owner", async () => "token", fetcher).load()).rejects.toThrow();
  });
  it("grava com versão condicional e interrompe conflito sem repetir", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 412 }));
    const cloud = new PersonalCloud("owner", async () => "token", fetcher);
    await expect(cloud.save(emptyPersonal("owner"), "v1")).rejects.toThrow("outro aparelho");
    expect(fetcher).toHaveBeenCalledTimes(1);
    expect(fetcher.mock.calls[0][1].headers["If-Match"]).toBe("v1");
  });
  it("criação exige ausência e não substitui arquivo concorrente", async () => {
    const fetcher = vi.fn().mockResolvedValue(new Response(null, { status: 409 }));
    await expect(new PersonalCloud("owner", async () => "token", fetcher).save(emptyPersonal("owner"), null)).rejects.toThrow("outro aparelho");
    expect(String(fetcher.mock.calls[0][0])).toContain("conflictBehavior=fail");
  });
  it("recusa leitura que mudou durante download", async () => {
    const fetcher = vi.fn().mockResolvedValueOnce(Response.json(metadata)).mockResolvedValueOnce(Response.json(emptyPersonal("owner"))).mockResolvedValueOnce(Response.json({ ...metadata, eTag: "v2" }));
    await expect(new PersonalCloud("owner", async () => "token", fetcher).load()).rejects.toThrow("durante");
  });
});
