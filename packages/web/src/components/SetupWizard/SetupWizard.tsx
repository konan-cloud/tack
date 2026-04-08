import React, { useRef, useState } from "react";
import {
  Cloud,
  Server,
  Database,
  Upload,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ChevronRight,
  ArrowLeft,
  FileJson,
  X,
} from "lucide-react";
import type { StorageConfig, StorageProviderType } from "@tack/shared";
import { api } from "../../api";

interface SetupWizardProps {
  onComplete: () => void;
  isReconfiguring?: boolean;
  onCancel?: () => void;
}

type Step = "provider" | "credentials" | "test";

interface S3Config {
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
  endpoint: string;
}

interface GCSConfig {
  projectId: string;
  keyFilename: string;
  keyFile: File | null;
}

interface AzureConfig {
  mode: "connectionString" | "accountKey";
  connectionString: string;
  accountName: string;
  accountKey: string;
}

const PROVIDERS: {
  id: StorageProviderType;
  label: string;
  description: string;
  icon: React.ReactNode;
}[] = [
  {
    id: "s3",
    label: "Amazon S3",
    description:
      "AWS S3 or any S3-compatible storage (MinIO, Backblaze B2, etc.)",
    icon: <Cloud className="w-8 h-8" />,
  },
  {
    id: "gcs",
    label: "Google Cloud Storage",
    description: "Google Cloud Storage buckets with a service account key",
    icon: <Server className="w-8 h-8" />,
  },
  {
    id: "azure",
    label: "Azure Blob Storage",
    description: "Microsoft Azure Blob Storage containers",
    icon: <Database className="w-8 h-8" />,
  },
];

function InputField({
  label,
  type = "text",
  value,
  onChange,
  placeholder,
  required,
  hint,
}: {
  label: string;
  type?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  required?: boolean;
  hint?: string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label className="text-xs font-medium uppercase tracking-wide text-vault-text-muted">
        {label}
        {required && <span className="text-red-400 ml-1">*</span>}
      </label>
      <input
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-[#11110f] border border-vault-border rounded px-3 py-2 text-sm text-vault-text placeholder-vault-text-muted focus:outline-none focus:border-[#5a5548] transition-colors"
      />
      {hint && <p className="text-xs text-vault-text-muted">{hint}</p>}
    </div>
  );
}

export function SetupWizard({
  onComplete,
  isReconfiguring,
  onCancel,
}: SetupWizardProps) {
  const [step, setStep] = useState<Step>("provider");
  const [provider, setProvider] = useState<StorageProviderType | null>(null);
  const [profileName, setProfileName] = useState("");

  const [s3, setS3] = useState<S3Config>({
    accessKeyId: "",
    secretAccessKey: "",
    region: "us-east-1",
    endpoint: "",
  });
  const [gcs, setGcs] = useState<GCSConfig>({
    projectId: "",
    keyFilename: "",
    keyFile: null,
  });
  const [azure, setAzure] = useState<AzureConfig>({
    mode: "connectionString",
    connectionString: "",
    accountName: "",
    accountKey: "",
  });

  const [testing, setTesting] = useState(false);
  const [testError, setTestError] = useState<string | null>(null);
  const [uploadingKey, setUploadingKey] = useState(false);
  const [keyUploaded, setKeyUploaded] = useState(false);

  const gcsFileRef = useRef<HTMLInputElement>(null);

  const handleProviderSelect = (p: StorageProviderType) => {
    setProvider(p);
    setProfileName(PROVIDERS.find(pr => pr.id === p)?.label ?? "");
    setStep("credentials");
    setTestError(null);
    setKeyUploaded(false);
  };

  const handleGcsFileChange = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGcs(g => ({ ...g, keyFile: file, keyFilename: "" }));
    setUploadingKey(true);
    setKeyUploaded(false);
    try {
      const result = await api.uploadGcsKey(file);
      setGcs(g => ({ ...g, keyFilename: result.path }));
      setKeyUploaded(true);
    } catch (err) {
      setTestError(
        err instanceof Error ? err.message : "Failed to upload key file",
      );
    } finally {
      setUploadingKey(false);
    }
  };

  const credentialsValid = (): boolean => {
    if (!provider) return false;
    if (provider === "s3")
      return !!(s3.accessKeyId && s3.secretAccessKey && s3.region);
    if (provider === "gcs") return !!(gcs.projectId && gcs.keyFilename);
    if (provider === "azure") {
      if (azure.mode === "connectionString") return !!azure.connectionString;
      return !!(azure.accountName && azure.accountKey);
    }
    return false;
  };

  const buildConfig = (): StorageConfig => {
    if (provider === "s3") {
      return {
        provider: "s3",
        s3: {
          accessKeyId: s3.accessKeyId,
          secretAccessKey: s3.secretAccessKey,
          region: s3.region,
          endpoint: s3.endpoint || undefined,
        },
      };
    }
    if (provider === "gcs") {
      return {
        provider: "gcs",
        gcs: {
          projectId: gcs.projectId,
          keyFilename: gcs.keyFilename,
        },
      };
    }
    return {
      provider: "azure",
      azure:
        azure.mode === "connectionString"
          ? { connectionString: azure.connectionString }
          : { accountName: azure.accountName, accountKey: azure.accountKey },
    };
  };

  const handleTest = async () => {
    setTesting(true);
    setTestError(null);
    try {
      await api.configure({
        ...buildConfig(),
        name: profileName.trim() || undefined,
      });
      // Brief pause then complete
      await new Promise(r => setTimeout(r, 600));
      onComplete();
    } catch (err) {
      setTestError(err instanceof Error ? err.message : "Connection failed");
    } finally {
      setTesting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#11110f] flex items-center justify-center p-6">
      <div className="w-full max-w-xl">
        {/* Header */}
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-vault-text tracking-tight mb-2">
            {isReconfiguring ? "Reconfigure Storage" : "Connect Your Storage"}
          </h1>
          <p className="text-sm text-vault-text-muted">
            {step === "provider" &&
              "Choose your cloud storage provider to get started."}
            {step === "credentials" &&
              `Enter your ${PROVIDERS.find(p => p.id === provider)?.label} credentials.`}
            {step === "test" && "Verify your connection before saving."}
          </p>
        </div>

        {/* Step indicator */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {(["provider", "credentials", "test"] as Step[]).map((s, i) => (
            <React.Fragment key={s}>
              <div
                className={`w-2 h-2 rounded-full transition-colors ${
                  s === step
                    ? "bg-vault-text"
                    : i < ["provider", "credentials", "test"].indexOf(step)
                      ? "bg-[#5a5548]"
                      : "bg-[#2a2825]"
                }`}
              />
              {i < 2 && <div className="w-8 h-px bg-[#2a2825]" />}
            </React.Fragment>
          ))}
        </div>

        {/* Step: Provider selection */}
        {step === "provider" && (
          <div className="flex flex-col gap-3">
            {PROVIDERS.map(p => (
              <button
                key={p.id}
                onClick={() => handleProviderSelect(p.id)}
                className="flex items-center gap-4 p-4 bg-[#1a1917] border border-vault-border rounded-lg hover:border-[#5a5548] hover:bg-[#1f1e1b] transition-all text-left group"
              >
                <div className="text-vault-text-muted group-hover:text-vault-text transition-colors shrink-0">
                  {p.icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-vault-text">
                    {p.label}
                  </p>
                  <p className="text-xs text-vault-text-muted mt-0.5">
                    {p.description}
                  </p>
                </div>
                <ChevronRight className="w-4 h-4 text-vault-text-muted shrink-0 opacity-0 group-hover:opacity-100 transition-opacity" />
              </button>
            ))}
            {isReconfiguring && onCancel && (
              <button
                onClick={onCancel}
                className="mt-2 text-sm text-vault-text-muted hover:text-vault-text transition-colors text-center"
              >
                Cancel
              </button>
            )}
          </div>
        )}

        {/* Step: Credentials */}
        {step === "credentials" && provider && (
          <div className="bg-[#1a1917] border border-vault-border rounded-lg p-6 flex flex-col gap-5">
            <InputField
              label="Profile Name"
              value={profileName}
              onChange={setProfileName}
              placeholder={PROVIDERS.find(p => p.id === provider)?.label ?? ""}
            />
            {provider === "s3" && (
              <>
                <InputField
                  label="Access Key ID"
                  value={s3.accessKeyId}
                  onChange={v => setS3(c => ({ ...c, accessKeyId: v }))}
                  placeholder="AKIAIOSFODNN7EXAMPLE"
                  required
                />
                <InputField
                  label="Secret Access Key"
                  type="password"
                  value={s3.secretAccessKey}
                  onChange={v => setS3(c => ({ ...c, secretAccessKey: v }))}
                  placeholder="••••••••••••••••"
                  required
                />
                <InputField
                  label="Region"
                  value={s3.region}
                  onChange={v => setS3(c => ({ ...c, region: v }))}
                  placeholder="us-east-1"
                  required
                />
                <InputField
                  label="Custom Endpoint"
                  value={s3.endpoint}
                  onChange={v => setS3(c => ({ ...c, endpoint: v }))}
                  placeholder="https://s3.example.com (optional)"
                  hint="Leave blank for AWS S3"
                />
              </>
            )}

            {provider === "gcs" && (
              <>
                <InputField
                  label="Project ID"
                  value={gcs.projectId}
                  onChange={v => setGcs(c => ({ ...c, projectId: v }))}
                  placeholder="my-gcp-project-123"
                  required
                />
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-medium uppercase tracking-wide text-vault-text-muted">
                    Service Account Key <span className="text-red-400">*</span>
                  </label>
                  <div
                    onClick={() => gcsFileRef.current?.click()}
                    className="flex items-center gap-3 border border-dashed border-vault-border rounded px-4 py-4 cursor-pointer hover:border-[#5a5548] hover:bg-[#11110f] transition-all"
                  >
                    {uploadingKey ? (
                      <Loader2 className="w-5 h-5 text-vault-text-muted animate-spin" />
                    ) : keyUploaded ? (
                      <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
                    ) : (
                      <FileJson className="w-5 h-5 text-vault-text-muted shrink-0" />
                    )}
                    <div className="flex-1 min-w-0">
                      {gcs.keyFile ? (
                        <p className="text-sm text-vault-text truncate">
                          {gcs.keyFile.name}
                        </p>
                      ) : (
                        <p className="text-sm text-vault-text-muted">
                          Click to upload service-account.json
                        </p>
                      )}
                      {keyUploaded && (
                        <p className="text-xs text-green-500 mt-0.5">
                          Uploaded successfully
                        </p>
                      )}
                    </div>
                    {gcs.keyFile && !uploadingKey && (
                      <button
                        onClick={e => {
                          e.stopPropagation();
                          setGcs(g => ({
                            ...g,
                            keyFile: null,
                            keyFilename: "",
                          }));
                          setKeyUploaded(false);
                        }}
                        className="p-1 text-vault-text-muted hover:text-vault-text rounded transition-colors"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                  <input
                    ref={gcsFileRef}
                    type="file"
                    accept=".json"
                    className="hidden"
                    onChange={handleGcsFileChange}
                  />
                  <p className="text-xs text-vault-text-muted">
                    JSON key file for a service account with Storage access
                  </p>
                </div>
              </>
            )}

            {provider === "azure" && (
              <>
                <div className="flex gap-2">
                  {(["connectionString", "accountKey"] as const).map(m => (
                    <button
                      key={m}
                      onClick={() => setAzure(c => ({ ...c, mode: m }))}
                      className={`flex-1 py-1.5 text-xs font-medium uppercase tracking-wide rounded border transition-colors ${
                        azure.mode === m
                          ? "bg-vault-selected border-[#5a5548] text-vault-text"
                          : "border-vault-border text-vault-text-muted hover:text-vault-text"
                      }`}
                    >
                      {m === "connectionString"
                        ? "Connection String"
                        : "Account Key"}
                    </button>
                  ))}
                </div>
                {azure.mode === "connectionString" ? (
                  <InputField
                    label="Connection String"
                    type="password"
                    value={azure.connectionString}
                    onChange={v =>
                      setAzure(c => ({ ...c, connectionString: v }))
                    }
                    placeholder="DefaultEndpointsProtocol=https;AccountName=..."
                    required
                  />
                ) : (
                  <>
                    <InputField
                      label="Account Name"
                      value={azure.accountName}
                      onChange={v => setAzure(c => ({ ...c, accountName: v }))}
                      placeholder="mystorageaccount"
                      required
                    />
                    <InputField
                      label="Account Key"
                      type="password"
                      value={azure.accountKey}
                      onChange={v => setAzure(c => ({ ...c, accountKey: v }))}
                      placeholder="••••••••••••••••"
                      required
                    />
                  </>
                )}
              </>
            )}

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => {
                  setStep("provider");
                  setTestError(null);
                }}
                className="flex items-center gap-1.5 text-sm text-vault-text-muted hover:text-vault-text transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                onClick={() => {
                  setStep("test");
                  setTestError(null);
                }}
                disabled={!credentialsValid() || uploadingKey}
                className="flex items-center gap-2 px-5 py-2 bg-[#CCC6B9] hover:bg-[#d8d3c8] text-[#11110f] text-sm font-medium rounded transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Continue
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* Step: Test & Save */}
        {step === "test" && provider && (
          <div className="bg-[#1a1917] border border-vault-border rounded-lg p-6 flex flex-col gap-5">
            <div className="flex flex-col gap-3">
              <p className="text-sm text-vault-text-muted">
                Ready to test the connection to{" "}
                <span className="text-vault-text font-medium">
                  {PROVIDERS.find(p => p.id === provider)?.label}
                </span>
                . This will verify your credentials and list available buckets.
              </p>

              {/* Summary */}
              <div className="bg-[#11110f] rounded p-3 text-xs text-vault-text-muted space-y-1 border border-vault-border">
                {profileName && (
                  <div className="flex justify-between">
                    <span>Name</span>
                    <span className="text-vault-text">{profileName}</span>
                  </div>
                )}
                {provider === "s3" && (
                  <>
                    <div className="flex justify-between">
                      <span>Provider</span>
                      <span className="text-vault-text">Amazon S3</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Region</span>
                      <span className="text-vault-text">{s3.region}</span>
                    </div>
                    {s3.endpoint && (
                      <div className="flex justify-between">
                        <span>Endpoint</span>
                        <span className="text-vault-text truncate max-w-[60%]">
                          {s3.endpoint}
                        </span>
                      </div>
                    )}
                  </>
                )}
                {provider === "gcs" && (
                  <>
                    <div className="flex justify-between">
                      <span>Provider</span>
                      <span className="text-vault-text">
                        Google Cloud Storage
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Project</span>
                      <span className="text-vault-text">{gcs.projectId}</span>
                    </div>
                  </>
                )}
                {provider === "azure" && (
                  <>
                    <div className="flex justify-between">
                      <span>Provider</span>
                      <span className="text-vault-text">
                        Azure Blob Storage
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Auth</span>
                      <span className="text-vault-text">
                        {azure.mode === "connectionString"
                          ? "Connection String"
                          : "Account Key"}
                      </span>
                    </div>
                  </>
                )}
              </div>

              {testError && (
                <div className="flex items-start gap-2 bg-red-900/20 border border-red-900/40 rounded p-3 text-sm text-red-400">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{testError}</span>
                </div>
              )}
            </div>

            <div className="flex items-center justify-between pt-2">
              <button
                onClick={() => {
                  setStep("credentials");
                  setTestError(null);
                }}
                disabled={testing}
                className="flex items-center gap-1.5 text-sm text-vault-text-muted hover:text-vault-text transition-colors disabled:opacity-40"
              >
                <ArrowLeft className="w-4 h-4" />
                Back
              </button>
              <button
                onClick={handleTest}
                disabled={testing}
                className="flex items-center gap-2 px-5 py-2 bg-[#CCC6B9] hover:bg-[#d8d3c8] text-[#11110f] text-sm font-medium rounded transition-colors disabled:opacity-60 disabled:cursor-not-allowed min-w-[120px] justify-center"
              >
                {testing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Connecting…
                  </>
                ) : testError ? (
                  "Retry"
                ) : (
                  <>
                    <Upload className="w-4 h-4" />
                    Connect
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
