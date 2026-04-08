import { BucketList } from "./BucketList";
import { useAppContext } from "../../contexts/AppContext";
import { ChevronRight } from "lucide-react";

export function NavigationSidebar() {
  const { sidebarOpen, toggleSidebar } = useAppContext();
  return (
    <>
      {/* Mobile overlay */}
      <div
        className={`fixed inset-0 bg-[#11110F] backdrop-blur-sm transition-opacity z-30 lg:hidden ${
          sidebarOpen ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        onClick={toggleSidebar}
      />

      {/* Sidebar */}
      <aside
        className={`
                fixed lg:static inset-y-0 left-0 z-40
                flex flex-col w-64 bg-[#11110F] border-r border-vault-border
                transform transition-transform duration-300 ease-in-out
                ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0 lg:w-0 lg:border-none lg:overflow-hidden"}
            `}
      >
        <div className="flex-1 overflow-y-auto py-4 px-3 space-y-6">
          <BucketList />
        </div>
      </aside>

      {/* Toggle button when closed (Desktop only) */}
      {!sidebarOpen && (
        <div className="hidden lg:flex fixed left-0 top-20 z-20">
          <button
            onClick={toggleSidebar}
            className="bg-vault-card border border-l-0 border-vault-border p-1.5 rounded-r-md text-vault-text-muted hover:text-vault-text shadow-md"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      )}
    </>
  );
}
