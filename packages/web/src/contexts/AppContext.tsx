import React, { createContext, useContext, useState, useMemo } from "react";

export type Tab = "buckets" | "documents" | "assets" | "settings";
export type Theme = "dark" | "light";

export interface User {
  name: string;
  avatar: string;
  email: string;
}

export interface AppState {
  activeTab: Tab;
  theme: Theme;
  user: User;
  sidebarOpen: boolean;
}

export interface AppActions {
  setActiveTab: (tab: Tab) => void;
  setTheme: (theme: Theme) => void;
  toggleSidebar: () => void;
}

export type AppContextType = AppState & AppActions;

const AppContext = createContext<AppContextType | undefined>(undefined);

const MOCK_USER: User = {
  name: "Demo User",
  avatar: "",
  email: "demo@tack.dev",
};

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [activeTab, setActiveTab] = useState<Tab>("buckets");
  const [theme, setTheme] = useState<Theme>("dark");
  const [user] = useState<User>(MOCK_USER);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const toggleSidebar = () => setSidebarOpen(prev => !prev);

  const value = useMemo(
    () => ({
      activeTab,
      theme,
      user,
      sidebarOpen,
      setActiveTab,
      setTheme,
      toggleSidebar,
    }),
    [activeTab, theme, user, sidebarOpen],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error("useAppContext must be used within an AppProvider");
  }
  return context;
}
