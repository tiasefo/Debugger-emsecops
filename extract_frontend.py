#!/usr/bin/env python3
"""Extract frontend code from Frontendcode.md into proper file structure."""

import re
import os

# Read the markdown file
with open('/home/afruheritage/Debugger/Frontendcode.md', 'r') as f:
    content = f.read()

# Base directory for output
base_dir = '/home/afruheritage/Debugger/frontend-vite'

# Pattern to match file sections
# Matches: ## N. `path/to/file.ext` (description)
pattern = r'##\s*\d+\.\s*`([^`]+)`.*?(?:\n```\w*\n(.*?)\n```|\n```\n(.*?)\n```)'

# Alternative pattern for files without code blocks (like index.html)
alt_pattern = r'##\s*\d+\.\s*`([^`]+)`'

# Track which files we've processed
processed = set()

# Find all code blocks
for match in re.finditer(r'##\s*\d+\.\s*`([^`]+)`(?:[^\n]*)\n\n```(?:\w+)?\n(.*?)\n```', content, re.DOTALL):
    filepath = match.group(1).strip()
    code = match.group(2)
    
    if filepath in processed:
        continue
    processed.add(filepath)
    
    # Skip package.json as reference only
    if filepath == 'package.json':
        print(f"Skipping {filepath} (reference only)")
        continue
    
    # Determine file extension for syntax check
    ext = os.path.splitext(filepath)[1]
    
    # For files with .html extension, create a proper index.html
    if filepath == 'index.html':
        code = '''<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DevSecOps Sentinel</title>
    <meta name="description" content="Unified DevSecOps observability and compliance platform" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>'''
    
    # Create directory if needed
    full_path = os.path.join(base_dir, filepath)
    os.makedirs(os.path.dirname(full_path), exist_ok=True)
    
    # Write file
    with open(full_path, 'w') as f:
        f.write(code)
    
    print(f"Created: {filepath}")

# Also need to handle files without code blocks (like index.html)
# Find all sections
for match in re.finditer(r'##\s*\d+\.\s*`([^`]+)`', content):
    filepath = match.group(1).strip()
    if filepath not in processed and filepath != 'package.json':
        processed.add(filepath)
        if filepath == 'index.html':
            full_path = os.path.join(base_dir, filepath)
            os.makedirs(os.path.dirname(full_path), exist_ok=True)
            with open(full_path, 'w') as f:
                f.write('''<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>DevSecOps Sentinel</title>
    <meta name="description" content="Unified DevSecOps observability and compliance platform" />
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>''')
            print(f"Created: {filepath}")

print(f"\n✅ Extraction complete! Total files: {len(processed)}")
print(f"Output directory: {base_dir}")
