import { createContext, useContext } from "react";
import type { Command, LoginPortal, State, User } from "./domain";
export type PortalCredentials = { email: string; password: string; portal: LoginPortal };
export interface LabContext {
  state: State;
  now: number;
  busy: boolean;
  sessionExpired: boolean;
  clearSessionExpired: () => void;
  run: (c: Command) => Promise<string | undefined>;
  signIn: (credentials: PortalCredentials) => Promise<User>;
  notify: (s: string) => void;
}
export const Context = createContext<LabContext | null>(null);
export function useLab() {
  const c = useContext(Context);
  if (!c) throw Error("LabProvider required");
  return c;
}
export function useUser() {
  const { state } = useLab();
  return state.users.find(
    (u) => u.id === state.session && u.active && u.verified,
  );
}
