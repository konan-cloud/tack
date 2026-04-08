# Tack Documentation

Tack is a web-based file explorer for cloud object storage. It provides a clean, modern interface for browsing, uploading, and managing files stored in AWS S3, Google Cloud Storage, or Azure Blob Storage.

## Table of Contents

- [Quick Start](#quick-start)
- [Installation](#installation)
- [Setup Wizard](#setup-wizard)
- [Configuration](#configuration)
  - [AWS S3](#aws-s3)
  - [Google Cloud Storage](#google-cloud-storage)
  - [Azure Blob Storage](#azure-blob-storage)
  - [S3-Compatible Storage](#s3-compatible-storage)
- [CLI Reference](#cli-reference)
- [Features](#features)
- [Multiple Profiles](#multiple-profiles)
- [Troubleshooting](#troubleshooting)
- [Security](#security)

---

## Quick Start

Get up and running in under a minute:

```bash
# Install globally
npm install -g @konan.cloud/tack

# Start the server
tack serve
```

Your browser will open automatically to `http://localhost:3000`. A setup wizard will guide you through connecting your first storage provider.

---

## Installation

### Global Installation (Recommended)

```bash
npm install -g @konan.cloud/tack
```

After installation, the `tack` command is available globally.

### Run Without Installing

Use npx to run Tack without a global install:

```bash
npx @konan.cloud/tack serve
```

### Requirements

- Node.js 20 or later
- A supported cloud storage account (AWS, GCP, or Azure)

---

## Setup Wizard

When you first launch Tack, you'll be guided through a setup wizard in the browser:

1. **Select Provider** — Choose AWS S3, Google Cloud Storage, or Azure Blob Storage
2. **Enter Credentials** — Provide your access keys or connection details
3. **Test Connection** — Tack verifies your credentials work
4. **Start Browsing** — You're ready to explore your buckets

Your configuration is saved locally in `~/.tack/config.json` so you don't need to re-enter credentials.

---

## Configuration

You can configure Tack through the setup wizard, environment variables, or a `.env` file.

### AWS S3

#### Via Setup Wizard

1. Select "Amazon S3" as your provider
2. Enter your Access Key ID and Secret Access Key
3. Select your AWS region

#### Via Environment Variables

Create a `.env` file in the directory where you run `tack serve`:

```bash
TACK_PROVIDER=s3
AWS_ACCESS_KEY_ID=AKIAIOSFODNN7EXAMPLE
AWS_SECRET_ACCESS_KEY=wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY
AWS_REGION=us-east-1
```

#### Required IAM Permissions

Your AWS credentials need these permissions:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": ["s3:ListAllMyBuckets", "s3:GetBucketLocation"],
      "Resource": "*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "s3:ListBucket",
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": [
        "arn:aws:s3:::your-bucket-name",
        "arn:aws:s3:::your-bucket-name/*"
      ]
    }
  ]
}
```

---

### Google Cloud Storage

#### Via Setup Wizard

1. Select "Google Cloud Storage" as your provider
2. Upload your service account JSON key file
3. Enter your GCP Project ID

#### Via Environment Variables

```bash
TACK_PROVIDER=gcs
GOOGLE_APPLICATION_CREDENTIALS=/path/to/service-account-key.json
GCS_PROJECT_ID=your-project-id
```

#### Creating a Service Account

1. Go to [Google Cloud Console](https://console.cloud.google.com)
2. Navigate to **IAM & Admin → Service Accounts**
3. Click **Create Service Account**
4. Grant the **Storage Admin** role (or more restrictive roles as needed)
5. Click **Create Key** and download the JSON file

---

### Azure Blob Storage

#### Via Setup Wizard

1. Select "Azure Blob Storage" as your provider
2. Enter your connection string, or your account name and key

#### Via Environment Variables

**Option 1: Connection String**

```bash
TACK_PROVIDER=azure
AZURE_STORAGE_CONNECTION_STRING=DefaultEndpointsProtocol=https;AccountName=...
```

**Option 2: Account Name + Key**

```bash
TACK_PROVIDER=azure
AZURE_STORAGE_ACCOUNT_NAME=yourstorageaccount
AZURE_STORAGE_ACCOUNT_KEY=your-account-key
```

#### Finding Your Connection String

1. Go to [Azure Portal](https://portal.azure.com)
2. Navigate to your Storage Account
3. Go to **Security + networking → Access keys**
4. Copy one of the connection strings

---

### S3-Compatible Storage

Tack supports S3-compatible storage providers like MinIO, DigitalOcean Spaces, Backblaze B2, and Cloudflare R2.

```bash
TACK_PROVIDER=s3
AWS_ACCESS_KEY_ID=your-access-key
AWS_SECRET_ACCESS_KEY=your-secret-key
AWS_REGION=auto
S3_ENDPOINT=https://your-endpoint.com
```

---

## CLI Reference

### `tack serve`

Start the Tack web server.

```bash
tack serve [options]
```

| Option                  | Description                             | Default     |
| ----------------------- | --------------------------------------- | ----------- |
| `-p, --port <number>`   | Port to run the server on               | `3000`      |
| `-H, --host <host>`     | Host to bind to                         | `localhost` |
| `--provider <provider>` | Storage provider (`s3`, `gcs`, `azure`) | `s3`        |
| `--no-open`             | Don't open browser automatically        | —           |

**Examples:**

```bash
# Start on port 8080
tack serve -p 8080

# Bind to all interfaces (for remote access)
tack serve -H 0.0.0.0

# Use Google Cloud Storage
tack serve --provider gcs

# Start without opening browser
tack serve --no-open
```

### `tack --help`

Display help information:

```bash
tack --help
tack serve --help
```

### `tack --version`

Display the installed version:

```bash
tack --version
```

---

## Features

### Browse Buckets and Objects

- View all buckets in your account
- Navigate folder hierarchies
- See file sizes, types, and last modified dates

### Upload Files

- Drag and drop files to upload
- Upload multiple files at once
- Progress indicators for large uploads
- Supports files up to 5GB

### Download Files

- Click any file to download
- Preview supported file types before downloading

### Preview Files

Tack can preview these file types directly in the browser:

- **Images** — PNG, JPEG, GIF, WebP, SVG
- **Text** — Plain text, Markdown, JSON, YAML
- **Code** — JavaScript, TypeScript, Python, and 50+ languages with syntax highlighting

### Create Folders

Create new folders (prefixes) to organize your storage.

### Delete Objects

Delete individual files or entire folders with confirmation.

### Search

Search for objects by name within the current bucket.

---

## Multiple Profiles

Tack supports multiple storage profiles, letting you switch between different accounts or providers.

### Adding a Profile

1. Click the settings icon in the top navigation
2. Select "Add Profile"
3. Complete the setup wizard for the new provider
4. Give the profile a memorable name

### Switching Profiles

1. Click the settings icon
2. Select the profile you want to use
3. The view refreshes with the new provider's buckets

### Managing Profiles

Profiles are stored in `~/.tack/config.json`. You can:

- Edit profile names
- Delete unused profiles
- Set a default active profile

---

## Troubleshooting

### "Access Denied" errors

- Verify your credentials are correct
- Check that your IAM user/service account has the required permissions
- For S3, ensure bucket policies allow access from your credentials

### "Bucket not found"

- Confirm the bucket exists in the correct region
- Check that your credentials have `ListBucket` permission

### Server won't start

- Check if port 3000 is already in use: `lsof -i :3000`
- Try a different port: `tack serve -p 8080`

### GCS "Invalid key file"

- Ensure the JSON file is a valid service account key
- Re-download the key from Google Cloud Console
- Check the file path is correct if using `GOOGLE_APPLICATION_CREDENTIALS`

### Azure "Connection refused"

- Verify your connection string or account credentials
- Check that your storage account allows access from your network
- Ensure firewall rules permit the connection

### Browser doesn't open automatically

- Manually navigate to `http://localhost:3000`
- Or use a different port if 3000 is blocked

---

## Security

### Credential Storage

- Credentials are stored locally in `~/.tack/config.json`
- The file is readable only by your user account
- Credentials are never sent to external servers

### Network Security

- Tack binds to `localhost` by default, meaning only your machine can access it
- To allow remote access, use `-H 0.0.0.0` — but be cautious on untrusted networks
- Consider using a reverse proxy (nginx, Caddy) with HTTPS for production use

### Best Practices

1. **Use least-privilege credentials** — Create dedicated IAM users/service accounts with only the permissions Tack needs
2. **Rotate credentials regularly** — Update your access keys periodically
3. **Don't expose to the internet** — Keep Tack on localhost unless you add authentication
4. **Review bucket policies** — Ensure your buckets don't have overly permissive public access

---

## Getting Help

- **GitHub Issues**: [github.com/konan-cloud/tack/issues](https://github.com/konan-cloud/tack/issues)
- **Documentation**: [github.com/konan-cloud/tack](https://github.com/konan-cloud/tack)

---

## License

MIT License — see [LICENSE](../LICENSE) for details.
