import React from "react";
import { useAppContext } from "../../contexts/AppContext";

interface LayoutProps {
  sidebar?: React.ReactNode;
  header?: React.ReactNode;
  statusBar?: React.ReactNode;
  children: React.ReactNode;
}

export function Layout({ sidebar, header, statusBar, children }: LayoutProps) {
  const { theme } = useAppContext();

  return (
    <div
      className={`flex h-screen ${theme === "dark" ? "bg-vault-bg text-vault-text" : "bg-white text-slate-900"}`}
    >
      {sidebar}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {header}
        <main className="flex-1 overflow-y-auto relative p-6">{children}</main>
        {statusBar}
      </div>
    </div>
  );
}
