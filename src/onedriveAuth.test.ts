import { afterEach, expect, it, vi } from "vitest";
const auth = vi.hoisted(() => ({ first: {homeAccountId:"first",username:"first@example.invalid"}, active: {homeAccountId:"active",username:"active@example.invalid"}, acquire: vi.fn(async()=>({accessToken:"active-token"})) }));
vi.mock("@azure/msal-browser",()=>({PublicClientApplication:class {
  initialize=async()=>{};
  handleRedirectPromise=async()=>null;
  getActiveAccount=()=>auth.active;
  getAllAccounts=()=>[auth.first,auth.active];
  acquireTokenSilent=auth.acquire;
}}));
afterEach(()=>{vi.unstubAllGlobals();vi.unstubAllEnvs();vi.resetModules();});
it("solicita token para a conta ativa, mesmo quando outra conta aparece primeiro no cache",async()=>{
  vi.stubEnv("VITE_MS_CLIENT_ID","test-client");
  vi.stubGlobal("location",{href:"https://example.invalid/"});
  const {getMicrosoftAccessToken}=await import("./onedrive");
  expect(await getMicrosoftAccessToken()).toBe("active-token");
  expect(auth.acquire).toHaveBeenCalledWith(expect.objectContaining({account:auth.active}));
});
