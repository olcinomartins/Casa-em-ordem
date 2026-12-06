import type { PersonalData } from "./domain";
import { validatePersonal } from "./logic";
const graph = "https://graph.microsoft.com/v1.0";
const path = "/me/drive/root:/CasaEmOrdem-Pessoal-v1.json";
export class PersonalConflict extends Error {
  constructor() { super("Os dados pessoais mudaram em outro aparelho. Sua cópia está preservada neste aparelho. Exporte-a antes de carregar a versão do OneDrive."); }
}
export class PersonalCloud {
  // Preserve o receptor nativo: Safari rejeita window.fetch chamado como método desta classe.
  constructor(private owner: string, private token: () => Promise<string>, private request: typeof fetch = (input, init) => globalThis.fetch(input, init)) {}
  private async metadata(token: string) {
    const response = await this.request(`${graph}${path}?$select=id,eTag,@microsoft.graph.downloadUrl`, { headers: { Authorization: `Bearer ${token}` }, cache: "no-store", signal: AbortSignal.timeout(20000) });
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`Não foi possível ler os dados pessoais no OneDrive (${response.status}).`);
    const item = await response.json();
    if (typeof item.eTag !== "string" || !item.eTag || typeof item.id !== "string") throw new Error("OneDrive não informou a versão do arquivo pessoal.");
    return item as { id: string; eTag: string; "@microsoft.graph.downloadUrl"?: string };
  }
  async load(): Promise<{ data: PersonalData; etag: string } | null> {
    const token = await this.token();
    const metadata = await this.metadata(token);
    if (!metadata) return null;
    const url = metadata["@microsoft.graph.downloadUrl"];
    if (!url || !url.startsWith("https://")) throw new Error("OneDrive não forneceu uma URL segura para leitura.");
    // A URL temporária já autoriza o download; nunca enviar token Graph a esse host.
    const response = await this.request(url, { cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(20000) });
    if (!response.ok) throw new Error(`Falha ao baixar dados pessoais (${response.status}).`);
    const data = validatePersonal(await response.json(), this.owner);
    const verified = await this.metadata(token);
    if (!verified || verified.id !== metadata.id || verified.eTag !== metadata.eTag) throw new Error("O arquivo pessoal mudou durante a leitura. Tente novamente.");
    return { data, etag: metadata.eTag };
  }
  async save(data: PersonalData, etag: string | null): Promise<string> {
    validatePersonal(data, this.owner);
    const content = JSON.stringify(data);
    if (new Blob([content]).size > 20 * 1024 * 1024) throw new Error("O arquivo pessoal ultrapassou 20 MB. Remova anexos grandes antes de salvar.");
    const token = await this.token();
    const response = await this.request(`${graph}${path}:/content${etag === null ? "?@microsoft.graph.conflictBehavior=fail" : ""}`, {
      method: "PUT", headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...(etag ? { "If-Match": etag } : { "If-None-Match": "*" }) }, body: content, signal: AbortSignal.timeout(20000),
    });
    if (response.status === 409 || response.status === 412) throw new PersonalConflict();
    if (!response.ok) throw new Error(`Não foi possível sincronizar dados pessoais (${response.status}). A cópia local foi preservada.`);
    const item = await response.json();
    if (typeof item.eTag !== "string" || !item.eTag) throw new Error("OneDrive salvou o arquivo sem informar sua versão. Recarregue após exportar a cópia local.");
    return item.eTag;
  }
}
