import { create } from "zustand";

export type Routes =
  | "home"
  | "about"
  | "experience"
  | "projects"
  | "certifications"
  | "tools"
  | "footer";

type NavigationState = {
  route: Routes;
  setRoute: (route: Routes) => void;
};

export const useNavigationStore = create<NavigationState>((set) => ({
  route: "home",
  setRoute: (route) => set({ route }),
}));
