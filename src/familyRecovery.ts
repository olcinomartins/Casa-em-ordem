import type { FamilyData } from "./domain";
import { mergeFamilySnapshots } from "./familyMerge";

/** Checkpoint unsent edits before a sign-in can adopt the official remote snapshot. */
export async function readFamilyOnSignIn(options: {
  pending: boolean;
  readLocal: () => Promise<FamilyData | undefined>;
  readRecovery: () => Promise<FamilyData | undefined>;
  preserve: (data: FamilyData) => Promise<void>;
  readRemote: () => Promise<FamilyData | null | undefined>;
  isCurrent: () => boolean;
}) {
  const previous = await options.readRecovery();
  const pending = options.pending ? await options.readLocal() : undefined;
  const recovery = pending ? previous ? mergeFamilySnapshots(previous, pending) : pending : previous;
  if (!options.isCurrent()) return;
  if (pending && recovery) await options.preserve(structuredClone(recovery));
  const remote = await options.readRemote();
  if (!options.isCurrent()) return;
  return { remote, recovery };
}
