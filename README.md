# Tack

A web-based file explorer for object storage. Supports AWS S3, Google Cloud Storage, and Azure Blob Storage.

## Features

- 📁 Browse files and folders across cloud storage providers
- ⬆️ Upload and download files
- 📂 Create and delete folders
- 👁️ Preview images and text files
- 🔍 Search across objects

## Installation

```bash
npm install -g @konan.cloud/tack
```

Or run directly with npx:

```bash
npx @konan.cloud/tack serve
```

## Usage

```bash
# Start the web UI on default port (3000)
tack serve

# Specify a custom port
tack serve -p 8080

# Use a specific provider
tack serve --provider s3
```

## Configuration

Create a `.env` file or set environment variables:

### AWS S3

```bash
TACK_PROVIDER=s3
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=us-east-1
```

### Google Cloud Storage

```bash
TACK_PROVIDER=gcs
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account.json
GCS_PROJECT_ID=your-project-id
```

### Azure Blob Storage

```bash
TACK_PROVIDER=azure
AZURE_STORAGE_CONNECTION_STRING=your-connection-string
```

## Development

```bash
# Install dependencies
pnpm install

# Start development servers
pnpm dev

# Build all packages
pnpm build

# Run type checking
pnpm typecheck
```

## Project Structure

```
tack/
├── packages/
│   ├── cli/      # CLI entry point (Commander.js)
│   ├── server/   # Backend API (Fastify)
│   ├── web/      # Frontend UI (React + Vite)
│   └── shared/   # Shared TypeScript types
└── ...
```

## License

MIT
