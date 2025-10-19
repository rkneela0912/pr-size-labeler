const core = require('@actions/core');
const github = require('@actions/github');

/**
 * Check if a file should be ignored based on patterns
 */
function shouldIgnoreFile(filename, ignorePatterns) {
  if (!ignorePatterns || ignorePatterns.length === 0) {
    return false;
  }
  
  return ignorePatterns.some(pattern => {
    // Convert glob pattern to regex
    const regexPattern = pattern
      .replace(/\./g, '\\.')
      .replace(/\*/g, '.*')
      .replace(/\?/g, '.');
    const regex = new RegExp(`^${regexPattern}$`);
    return regex.test(filename);
  });
}

/**
 * Calculate the total lines changed in a PR, excluding ignored files
 */
async function calculateLinesChanged(octokit, owner, repo, pullNumber, ignorePatterns) {
  let totalChanges = 0;
  let page = 1;
  const perPage = 100;
  
  while (true) {
    const { data: files } = await octokit.rest.pulls.listFiles({
      owner,
      repo,
      pull_number: pullNumber,
      per_page: perPage,
      page: page
    });
    
    if (files.length === 0) {
      break;
    }
    
    for (const file of files) {
      // Skip ignored files
      if (shouldIgnoreFile(file.filename, ignorePatterns)) {
        core.info(`Ignoring file: ${file.filename}`);
        continue;
      }
      
      // Add additions and deletions
      totalChanges += file.additions + file.deletions;
    }
    
    // If we got fewer files than perPage, we're done
    if (files.length < perPage) {
      break;
    }
    
    page++;
  }
  
  return totalChanges;
}

/**
 * Determine the size label based on lines changed
 */
function determineSizeLabel(linesChanged, thresholds, labels) {
  if (linesChanged <= thresholds.xs) {
    return { size: 'XS', label: labels.xs };
  } else if (linesChanged <= thresholds.s) {
    return { size: 'S', label: labels.s };
  } else if (linesChanged <= thresholds.m) {
    return { size: 'M', label: labels.m };
  } else if (linesChanged <= thresholds.l) {
    return { size: 'L', label: labels.l };
  } else {
    return { size: 'XL', label: labels.xl };
  }
}

/**
 * Get all size labels to remove (all except the current one)
 */
function getSizeLabelsToRemove(currentLabel, allLabels) {
  return allLabels.filter(label => label !== currentLabel);
}

/**
 * Main function
 */
async function run() {
  try {
    // Get inputs
    const token = core.getInput('github_token', { required: true });
    const ignoreFilesInput = core.getInput('ignore_files');
    
    // Parse ignore patterns
    const ignorePatterns = ignoreFilesInput
      ? ignoreFilesInput.split(',').map(p => p.trim()).filter(p => p)
      : [];
    
    // Get label names
    const labels = {
      xs: core.getInput('xs_label'),
      s: core.getInput('s_label'),
      m: core.getInput('m_label'),
      l: core.getInput('l_label'),
      xl: core.getInput('xl_label')
    };
    
    // Get thresholds
    const thresholds = {
      xs: parseInt(core.getInput('xs_max_lines')),
      s: parseInt(core.getInput('s_max_lines')),
      m: parseInt(core.getInput('m_max_lines')),
      l: parseInt(core.getInput('l_max_lines'))
    };
    
    // Get GitHub context
    const context = github.context;
    
    // Only run on pull requests
    if (!context.payload.pull_request) {
      core.warning('This action only works on pull_request events');
      return;
    }
    
    const pullRequest = context.payload.pull_request;
    const pullNumber = pullRequest.number;
    const { owner, repo } = context.repo;
    
    core.info(`Processing PR #${pullNumber} in ${owner}/${repo}`);
    
    // Initialize Octokit
    const octokit = github.getOctokit(token);
    
    // Calculate lines changed
    core.info('Calculating lines changed...');
    const linesChanged = await calculateLinesChanged(
      octokit,
      owner,
      repo,
      pullNumber,
      ignorePatterns
    );
    
    core.info(`Total lines changed: ${linesChanged}`);
    
    // Determine size label
    const { size, label } = determineSizeLabel(linesChanged, thresholds, labels);
    
    core.info(`PR size: ${size} (label: ${label})`);
    
    // Get all size labels
    const allSizeLabels = Object.values(labels);
    
    // Get current labels on the PR
    const { data: currentLabels } = await octokit.rest.issues.listLabelsOnIssue({
      owner,
      repo,
      issue_number: pullNumber
    });
    
    const currentLabelNames = currentLabels.map(l => l.name);
    
    // Check if we need to make any changes
    const hasCorrectLabel = currentLabelNames.includes(label);
    const hasOtherSizeLabels = currentLabelNames.some(
      l => allSizeLabels.includes(l) && l !== label
    );
    
    if (hasCorrectLabel && !hasOtherSizeLabels) {
      core.info(`PR already has the correct size label: ${label}`);
    } else {
      // Remove old size labels
      const labelsToRemove = getSizeLabelsToRemove(label, allSizeLabels);
      for (const labelToRemove of labelsToRemove) {
        if (currentLabelNames.includes(labelToRemove)) {
          core.info(`Removing old size label: ${labelToRemove}`);
          try {
            await octokit.rest.issues.removeLabel({
              owner,
              repo,
              issue_number: pullNumber,
              name: labelToRemove
            });
          } catch (error) {
            // Label might not exist, that's okay
            core.debug(`Could not remove label ${labelToRemove}: ${error.message}`);
          }
        }
      }
      
      // Add the new size label
      if (!hasCorrectLabel) {
        core.info(`Adding size label: ${label}`);
        
        // First, ensure the label exists in the repository
        try {
          await octokit.rest.issues.getLabel({
            owner,
            repo,
            name: label
          });
        } catch (error) {
          // Label doesn't exist, create it
          core.info(`Creating label: ${label}`);
          const colors = {
            [labels.xs]: '00ff00',  // Green
            [labels.s]: '66ff66',   // Light green
            [labels.m]: 'ffff00',   // Yellow
            [labels.l]: 'ff9900',   // Orange
            [labels.xl]: 'ff0000'   // Red
          };
          
          await octokit.rest.issues.createLabel({
            owner,
            repo,
            name: label,
            color: colors[label] || '0366d6',
            description: `Pull request size: ${size}`
          });
        }
        
        // Add the label to the PR
        await octokit.rest.issues.addLabels({
          owner,
          repo,
          issue_number: pullNumber,
          labels: [label]
        });
      }
      
      core.info(`✅ Successfully labeled PR as ${size}`);
    }
    
    // Set outputs
    core.setOutput('size', size);
    core.setOutput('lines_changed', linesChanged.toString());
    
  } catch (error) {
    core.setFailed(`Action failed: ${error.message}`);
  }
}

run();

