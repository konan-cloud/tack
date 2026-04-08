import React from "react";
import { User, Settings, LogOut } from "lucide-react";
import { useAppContext } from "../../contexts/AppContext";

export function UserMenu() {
  const { user } = useAppContext();

  return (
    <button className="flex items-center justify-center w-8 h-8 rounded-lg bg-vault-accent text-vault-bg hover:bg-vault-text transition-colors">
      {user.avatar ? (
        <img
          src={user.avatar}
          alt={user.name}
          className="w-8 h-8 rounded-lg object-cover"
        />
      ) : (
        <User className="w-4 h-4" />
      )}
    </button>
  );
}
