#!/bin/bash
# install-plugin.sh
# Installation script for Email Sync Obsidian plugin

VAULT_PATH="/home/tobiasp/Projects/chapters/obsidian/chapters"  # Change this to your vault path
PLUGIN_DIR="$VAULT_PATH/.obsidian/plugins/email-sync"

# Check if vault path is set
if [ "$VAULT_PATH" = "/path/to/your/vault" ]; then
    echo "Error: Please edit this script and set VAULT_PATH to your actual Obsidian vault path"
    echo "Example: VAULT_PATH=\"/home/username/Documents/MyVault\""
    exit 1
fi

# Check if vault exists
if [ ! -d "$VAULT_PATH" ]; then
    echo "Error: Vault path does not exist: $VAULT_PATH"
    exit 1
fi

# Check if required files exist
if [ ! -f "main.js" ] || [ ! -f "manifest.json" ] || [ ! -f "styles.css" ]; then
    echo "Error: Required plugin files not found. Please run 'npm run build' first."
    exit 1
fi

# Create plugin directory
echo "Creating plugin directory: $PLUGIN_DIR"
mkdir -p "$PLUGIN_DIR"

# Copy files
echo "Copying plugin files..."
cp main.js "$PLUGIN_DIR/"
cp manifest.json "$PLUGIN_DIR/"
cp styles.css "$PLUGIN_DIR/"

echo "✅ Plugin installed successfully!"
echo ""
echo "Next steps:"
echo "1. Open Obsidian"
echo "2. Go to Settings → Community plugins"
echo "3. Find 'Email Sync' and toggle it ON"
echo "4. Configure your IMAP settings in Settings → Email Sync"
echo ""
echo "Plugin location: $PLUGIN_DIR"
