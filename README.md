# PR Size Labeler 🏷️

[![GitHub release](https://img.shields.io/github/v/release/rkneela0912/pr-size-labeler)](https://github.com/rkneela0912/pr-size-labeler/releases) [![MIT License](https://img.shields.io/badge/License-MIT-blue.svg)](https://opensource.org/licenses/MIT)

Automatically label pull requests based on the size of code changes. This GitHub Action helps reviewers quickly assess the scope of a PR and prioritize their review queue.

When a pull request is opened or updated, this action calculates the total lines changed and applies an appropriate size label: **XS**, **S**, **M**, **L**, or **XL**.

## Why Use PR Size Labeler?

- **⚡ Speed Up Code Reviews:** Reviewers can quickly identify small PRs that can be reviewed immediately
- **📊 Better Planning:** Helps teams estimate review time and prioritize work
- **🎯 Encourage Best Practices:** Motivates developers to keep PRs small and focused
- **🔧 Fully Customizable:** Configure thresholds and label names to match your workflow
- **🚀 Zero Maintenance:** Runs automatically on every PR

## Features

- **Automatic Size Detection:** Calculates total lines changed (additions + deletions)
- **Smart Label Management:** Removes old size labels and applies the correct one
- **Customizable Thresholds:** Define your own size boundaries
- **File Exclusions:** Ignore generated files, lock files, or documentation
- **Auto-Create Labels:** Creates size labels with appropriate colors if they don't exist
- **Works with Drafts:** Labels draft PRs too

## Quick Start

Create a workflow file at `.github/workflows/pr-size-labeler.yml`:

```yaml
name: PR Size Labeler

on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  label:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
      issues: write
    steps:
      - name: Label PR by size
        uses: rkneela0912/pr-size-labeler@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
```

That's it! Now every PR will automatically get a size label.

## Default Size Categories

| Label | Lines Changed | Color | Description |
|-------|---------------|-------|-------------|
| `size/XS` | 0-10 | 🟢 Green | Tiny change, quick review |
| `size/S` | 11-100 | 🟢 Light Green | Small change, easy to review |
| `size/M` | 101-500 | 🟡 Yellow | Medium change, needs focus |
| `size/L` | 501-1000 | 🟠 Orange | Large change, significant review time |
| `size/XL` | 1000+ | 🔴 Red | Extra large, consider splitting |

## Configuration

### Custom Thresholds

Adjust the size boundaries to match your team's preferences:

```yaml
- name: Label PR by size
  uses: rkneela0912/pr-size-labeler@v1
  with:
    github_token: ${{ secrets.GITHUB_TOKEN }}
    xs_max_lines: 20      # XS: 0-20 lines
    s_max_lines: 200      # S: 21-200 lines
    m_max_lines: 800      # M: 201-800 lines
    l_max_lines: 1500     # L: 801-1500 lines
    # XL: 1501+ lines
```

### Custom Label Names

Use your own label naming convention:

```yaml
- name: Label PR by size
  uses: rkneela0912/pr-size-labeler@v1
  with:
    github_token: ${{ secrets.GITHUB_TOKEN }}
    xs_label: 'pr-tiny'
    s_label: 'pr-small'
    m_label: 'pr-medium'
    l_label: 'pr-large'
    xl_label: 'pr-huge'
```

### Ignore Files

Exclude certain files from the line count (e.g., generated files, lock files):

```yaml
- name: Label PR by size
  uses: rkneela0912/pr-size-labeler@v1
  with:
    github_token: ${{ secrets.GITHUB_TOKEN }}
    ignore_files: 'package-lock.json,yarn.lock,*.md,dist/*,*.min.js'
```

**Pattern matching:**
- `*.md` - All markdown files
- `dist/*` - All files in dist directory
- `package-lock.json` - Specific file

## Inputs

| Input | Description | Default | Required |
|-------|-------------|---------|----------|
| `github_token` | GitHub token for API access | - | ✅ Yes |
| `xs_label` | Label for extra small PRs | `size/XS` | No |
| `s_label` | Label for small PRs | `size/S` | No |
| `m_label` | Label for medium PRs | `size/M` | No |
| `l_label` | Label for large PRs | `size/L` | No |
| `xl_label` | Label for extra large PRs | `size/XL` | No |
| `xs_max_lines` | Max lines for XS | `10` | No |
| `s_max_lines` | Max lines for S | `100` | No |
| `m_max_lines` | Max lines for M | `500` | No |
| `l_max_lines` | Max lines for L | `1000` | No |
| `ignore_files` | Comma-separated file patterns to ignore | `''` | No |

## Outputs

| Output | Description |
|--------|-------------|
| `size` | The size label applied (XS, S, M, L, or XL) |
| `lines_changed` | Total number of lines changed |

### Using Outputs

```yaml
- name: Label PR by size
  id: size
  uses: rkneela0912/pr-size-labeler@v1
  with:
    github_token: ${{ secrets.GITHUB_TOKEN }}

- name: Comment on large PRs
  if: steps.size.outputs.size == 'XL'
  uses: actions/github-script@v7
  with:
    script: |
      github.rest.issues.createComment({
        issue_number: context.issue.number,
        owner: context.repo.owner,
        repo: context.repo.repo,
        body: '⚠️ This PR is very large. Consider splitting it into smaller PRs for easier review.'
      })
```

## Permissions

This action requires the following permissions:

```yaml
permissions:
  pull-requests: write  # To add/remove labels
  issues: write         # PRs are issues in GitHub's API
```

## Examples

### Basic Usage

```yaml
name: PR Size Labeler
on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  label:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
      issues: write
    steps:
      - uses: rkneela0912/pr-size-labeler@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
```

### With Custom Configuration

```yaml
name: PR Size Labeler
on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  label:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
      issues: write
    steps:
      - uses: rkneela0912/pr-size-labeler@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
          xs_max_lines: 25
          s_max_lines: 150
          m_max_lines: 600
          l_max_lines: 1200
          ignore_files: '*.lock,*.md,dist/*'
```

### With Automated Comments

```yaml
name: PR Size Labeler
on:
  pull_request:
    types: [opened, synchronize, reopened]

jobs:
  label:
    runs-on: ubuntu-latest
    permissions:
      pull-requests: write
      issues: write
    steps:
      - name: Label by size
        id: labeler
        uses: rkneela0912/pr-size-labeler@v1
        with:
          github_token: ${{ secrets.GITHUB_TOKEN }}
      
      - name: Encourage small PRs
        if: steps.labeler.outputs.size == 'XL'
        uses: actions/github-script@v7
        with:
          github-token: ${{ secrets.GITHUB_TOKEN }}
          script: |
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              owner: context.repo.owner,
              repo: context.repo.repo,
              body: '🚨 **Large PR Detected** (${{ steps.labeler.outputs.lines_changed }} lines)\n\nConsider splitting this into smaller PRs for:\n- Faster reviews\n- Easier testing\n- Reduced merge conflicts\n- Better git history'
            })
```

## How It Works

1. **Triggered on PR events** - Runs when a PR is opened, updated, or reopened
2. **Fetches all changed files** - Uses GitHub API to get the PR's file list
3. **Calculates total changes** - Sums additions and deletions (excluding ignored files)
4. **Determines size category** - Compares total to configured thresholds
5. **Manages labels** - Removes old size labels and applies the correct one
6. **Creates labels if needed** - Auto-creates size labels with appropriate colors

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

This project is licensed under the [MIT License](LICENSE).

## Support

If you find this action helpful, please ⭐ star the repository!

For issues or feature requests, please [open an issue](https://github.com/rkneela0912/pr-size-labeler/issues).


## 📊 Statistics

Helps teams prioritize reviews by automatically categorizing PR sizes.

- Saves ~5 minutes per PR review
- Improves review queue management
- Reduces review bottlenecks

## 🤝 Contributing

Contributions are welcome! Feel free to:
- 🐛 Report bugs
- 💡 Suggest features
- 🔧 Submit pull requests

See [CONTRIBUTING.md](CONTRIBUTING.md) for guidelines.
