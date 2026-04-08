import { useRef } from "react";
import Editor, { loader } from "@monaco-editor/react";
import type { OnMount } from "@monaco-editor/react";
import { Loader2 } from "lucide-react";

// Configure Monaco to load from CDN (avoids bundling the heavy worker files)
loader.config({
  paths: {
    vs: "https://cdn.jsdelivr.net/npm/monaco-editor@0.47.0/min/vs",
  },
});

interface MonacoEditorProps {
  value: string;
  language: string;
  readOnly?: boolean;
  onChange?: (value: string) => void;
  onSave?: () => void;
  onDiscard?: () => void;
}

export function MonacoEditor({
  value,
  language,
  readOnly = false,
  onChange,
  onSave,
  onDiscard,
}: MonacoEditorProps) {
  const editorRef = useRef<Parameters<OnMount>[0] | null>(null);

  const handleMount: OnMount = (editor, monaco) => {
    editorRef.current = editor;

    // Define custom theme matching the app's color scheme
    monaco.editor.defineTheme("vault-dark", {
      base: "vs-dark",
      inherit: true,
      rules: [],
      colors: {
        "editor.background": "#11110f",
        "editor.foreground": "#f4eddf",
        "editor.lineHighlightBackground": "#1a1917",
        "editorLineNumber.foreground": "#5a5548",
        "editorLineNumber.activeForeground": "#8a8274",
        "editor.selectionBackground": "#2a2825",
        "editor.inactiveSelectionBackground": "#1a1917",
        "editorIndentGuide.background1": "#2a2825",
        "editorIndentGuide.activeBackground1": "#3a3835",
        "scrollbarSlider.background": "#2a282580",
        "scrollbarSlider.hoverBackground": "#3a3835",
        "scrollbarSlider.activeBackground": "#3a3835",
      },
    });

    monaco.editor.setTheme("vault-dark");

    // Register shortcuts inside Monaco (window listeners don't reach inside Monaco's context)
    if (onSave) {
      editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyS, onSave);
    }
    if (onDiscard) {
      editor.addCommand(monaco.KeyCode.Escape, onDiscard);
    }
  };

  return (
    <Editor
      height="100%"
      language={language}
      value={value}
      theme="vault-dark"
      onMount={handleMount}
      onChange={v => onChange?.(v ?? "")}
      options={{
        readOnly,
        fontSize: 13,
        fontFamily: "'Inter', 'Menlo', 'Monaco', 'Courier New', monospace",
        lineNumbers: "on",
        minimap: { enabled: false },
        scrollBeyondLastLine: false,
        wordWrap: "on",
        tabSize: 2,
        renderWhitespace: "selection",
        smoothScrolling: true,
        cursorSmoothCaretAnimation: "on",
        padding: { top: 12, bottom: 12 },
        overviewRulerBorder: false,
        renderLineHighlight: readOnly ? "none" : "line",
      }}
      loading={
        <div className="flex items-center justify-center h-full">
          <Loader2 className="w-6 h-6 text-vault-text-muted animate-spin" />
        </div>
      }
    />
  );
}
