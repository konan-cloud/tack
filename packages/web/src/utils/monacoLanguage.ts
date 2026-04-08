const EXT_TO_LANGUAGE: Record<string, string> = {
  // JavaScript / TypeScript
  js: "javascript",
  mjs: "javascript",
  cjs: "javascript",
  jsx: "javascript",
  ts: "typescript",
  tsx: "typescript",

  // Web
  html: "html",
  htm: "html",
  css: "css",
  scss: "scss",
  less: "less",

  // Data / Config
  json: "json",
  xml: "xml",
  yaml: "yaml",
  yml: "yaml",
  toml: "ini",
  ini: "ini",
  conf: "ini",
  env: "ini",

  // Shell
  sh: "shell",
  bash: "shell",
  zsh: "shell",

  // Query
  sql: "sql",

  // Backend languages
  py: "python",
  rb: "ruby",
  rs: "rust",
  go: "go",
  java: "java",
  cs: "csharp",
  cpp: "cpp",
  cc: "cpp",
  c: "c",
  h: "c",
  php: "php",
  swift: "swift",
  kt: "kotlin",
  r: "r",

  // Infra
  dockerfile: "dockerfile",

  // Plain text
  txt: "plaintext",
  log: "plaintext",
  csv: "plaintext",
  md: "markdown",
  markdown: "markdown",
};

/**
 * Returns the Monaco language ID for a given file name,
 * or null if the file type is not supported for editing.
 */
export function getMonacoLanguage(fileName: string): string | null {
  const lower = fileName.toLowerCase();

  // Special case: Dockerfile has no extension
  if (lower === "dockerfile" || lower.endsWith(".dockerfile")) {
    return "dockerfile";
  }

  const ext = lower.split(".").pop() ?? "";
  return EXT_TO_LANGUAGE[ext] ?? null;
}

/**
 * Returns true if the file can be opened in Monaco for editing.
 */
export function isEditable(fileName: string): boolean {
  return getMonacoLanguage(fileName) !== null;
}
