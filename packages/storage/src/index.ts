// TypeScript Sandbox Storage module
import * as fs from 'fs';
import * as path from 'path';
import { simpleGit, SimpleGit } from 'simple-git';

export interface GitConfig {
  userName?: string;
  userEmail?: string;
  options?: Record<string, string>;
}

export interface RepoStatus {
  staged: string[];
  unstaged: string[];
  untracked: string[];
  clean: boolean;
  error?: string;
}

export interface RemoteInfo {
  name: string;
  refs: string;
  pushUrl: string;
}

export interface CommitHistory {
  hash: string;
  message: string;
  date: string;
  author: string;
}

export class Storage {
  private repoPath: string;
  private gitRoot: string;
  private repo: SimpleGit | null = null;

  constructor(repoPath: string, gitRoot?: string) {
    this.repoPath = repoPath;
    this.gitRoot = gitRoot || repoPath; // Default to repoPath if gitRoot not specified
  }

  async initialize(repoPath: string | null = null): Promise<SimpleGit> {
    try {
      // Update repoPath if provided
      if (repoPath) {
        this.repoPath = repoPath;
      }
      
      // Create repository directory if it doesn't exist
      if (!fs.existsSync(this.repoPath)) {
        fs.mkdirSync(this.repoPath, { recursive: true });
      }

      // Initialize simple-git at gitRoot (not repoPath)
      this.repo = simpleGit(this.gitRoot);

      // Check if it's already a git repository at gitRoot
      if (!fs.existsSync(path.join(this.gitRoot, '.git'))) {
        // Initialize a new repository at gitRoot
        try {
          await this.repo.init();
          // Set up basic configuration
          await this.setupBasicConfig();
        } catch (error: any) {
          throw new Error(`Failed to initialize git repository: ${error.message}`);
        }
      }
      
      return this.repo;
    } catch (error: any) {
      throw new Error(`Failed to initialize repository: ${error.message}`);
    }
  }

  async addFile(filePath: string, content: string): Promise<{ success: boolean; message: string; path?: string }> {
    try {
      const fullPath = path.join(this.repoPath, filePath);
      const dir = path.dirname(fullPath);
      
      // Create directory if it doesn't exist
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      
      // Write file content
      fs.writeFileSync(fullPath, content);
      
      // Add file to git using relative path from gitRoot
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      const gitRelativePath = path.relative(this.gitRoot, fullPath);
      await this.repo.add(gitRelativePath);
      
      return {
        success: true,
        message: `File ${filePath} added successfully`,
        path: fullPath
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to add file: ${error.message}`
      };
    }
  }

  async updateFile(filePath: string, content: string): Promise<{ success: boolean; message: string; path?: string }> {
    try {
      const fullPath = path.join(this.repoPath, filePath);
      
      if (!fs.existsSync(fullPath)) {
        return {
          success: false,
          message: `File ${filePath} does not exist`
        };
      }
      
      // Update file content
      fs.writeFileSync(fullPath, content);
      
      // Stage the changes using relative path from gitRoot
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      const gitRelativePath = path.relative(this.gitRoot, fullPath);
      await this.repo.add(gitRelativePath);
      
      return {
        success: true,
        message: `File ${filePath} updated successfully`,
        path: fullPath
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to update file: ${error.message}`
      };
    }
  }

  async getFile(filePath: string): Promise<{ success: boolean; content?: string; path?: string; message?: string }> {
    try {
      const fullPath = path.join(this.repoPath, filePath);
      
      if (!fs.existsSync(fullPath)) {
        return {
          success: false,
          message: `File ${filePath} does not exist`
        };
      }
      
      const content = fs.readFileSync(fullPath, 'utf8');
      
      return {
        success: true,
        content: content,
        path: fullPath
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to read file: ${error.message}`
      };
    }
  }

  async deleteFile(filePath: string): Promise<{ success: boolean; message: string }> {
    try {
      const fullPath = path.join(this.repoPath, filePath);
      
      if (!fs.existsSync(fullPath)) {
        return {
          success: false,
          message: `File ${filePath} does not exist`
        };
      }
      
      // Remove file
      fs.unlinkSync(fullPath);
      
      // Stage the deletion using relative path from gitRoot
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      const gitRelativePath = path.relative(this.gitRoot, fullPath);
      await this.repo.add(gitRelativePath);
      
      return {
        success: true,
        message: `File ${filePath} deleted successfully`
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to delete file: ${error.message}`
      };
    }
  }

  async commit(message: string): Promise<{ success: boolean; message: string }> {
    try {
      // Check if there are staged changes
      const status = await this.getStatus();
      if (status.staged.length === 0) {
        return {
          success: false,
          message: 'No staged changes to commit'
        };
      }
      
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      await this.repo.commit(message);
      
      return {
        success: true,
        message: 'Changes committed successfully'
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to commit changes: ${error.message}`
      };
    }
  }

  async getStatus(): Promise<RepoStatus> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      const status = await this.repo.status();
      
      const staged: string[] = [];
      const unstaged: string[] = [];
      const untracked: string[] = [];
      
      // Process modified files
      status.modified.forEach(file => {
        unstaged.push(file);
      });
      
      // Process created files
      status.created.forEach(file => {
        staged.push(file);
      });
      
      // Process deleted files
      status.deleted.forEach(file => {
        unstaged.push(file);
      });
      
      // Process renamed files
      status.renamed.forEach(file => {
        staged.push(file.to);
      });
      
      // Process untracked files
      status.not_added.forEach(file => {
        untracked.push(file);
      });
      
      // Process staged files
      status.staged.forEach(file => {
        staged.push(file);
      });
      
      return {
        staged,
        unstaged,
        untracked,
        clean: status.isClean()
      };
    } catch (error: any) {
      return {
        staged: [],
        unstaged: [],
        untracked: [],
        clean: false,
        error: error.message
      };
    }
  }

  async getHistory(filePath: string): Promise<CommitHistory[]> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      const log = await this.repo.log({ file: filePath });
      
      return log.all.map(commit => ({
        hash: commit.hash.substring(0, 7),
        message: commit.message || '',
        date: commit.date || '',
        author: commit.author_name || ''
      }));
    } catch (error: any) {
      return [];
    }
  }

  /**
   * Set Git configuration values
   * @param config - Configuration object
   * @param scope - Configuration scope ('local', 'global', 'system')
   * @returns Result of the operation
   */
  async setConfig(config: GitConfig, scope: 'local' | 'global' | 'system' = 'local'): Promise<{ success: boolean; message: string; changes?: any[] }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      const results: any[] = [];
      
      // Set user name if provided
      if (config.userName) {
        await this.repo.raw(['config', `--${scope}`, 'user.name', config.userName]);
        results.push({ key: 'user.name', value: config.userName, scope });
      }
      
      // Set user email if provided
      if (config.userEmail) {
        await this.repo.raw(['config', `--${scope}`, 'user.email', config.userEmail]);
        results.push({ key: 'user.email', value: config.userEmail, scope });
      }
      
      // Set additional options if provided
      if (config.options && typeof config.options === 'object') {
        for (const [key, value] of Object.entries(config.options)) {
          await this.repo.raw(['config', `--${scope}`, key, value]);
          results.push({ key, value, scope });
        }
      }
      
      return {
        success: true,
        message: `Configuration updated successfully`,
        changes: results
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to set configuration: ${error.message}`
      };
    }
  }

  /**
   * Get Git configuration value
   * @param key - Configuration key (e.g., 'user.name')
   * @param scope - Configuration scope ('local', 'global', 'system')
   * @returns Result containing the configuration value
   */
  async getConfig(key: string, scope: 'local' | 'global' | 'system' = 'local'): Promise<{ success: boolean; key?: string; value?: string; scope?: string; message?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      const result = await this.repo.raw(['config', `--${scope}`, '--get', key]);
      
      return {
        success: true,
        key,
        value: result.trim(),
        scope
      };
    } catch (error: any) {
      // If the key doesn't exist, return a more helpful message
      if (error.message.includes('exit code: 1')) {
        return {
          success: false,
          message: `Configuration key '${key}' not found in ${scope} scope`
        };
      }
      
      return {
        success: false,
        message: `Failed to get configuration for ${key}: ${error.message}`
      };
    }
  }

  /**
   * Get all Git configuration values
   * @param scope - Configuration scope ('local', 'global', 'system')
   * @returns Result containing all configuration values
   */
  async listConfig(scope: 'local' | 'global' | 'system' = 'local'): Promise<{ success: boolean; scope: string; config?: any; message?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      const result = await this.repo.raw(['config', `--${scope}`, '--list']);
      const lines = result.trim().split('\n');
      const config: any = {};
      
      lines.forEach(line => {
        const [key, value] = line.split('=');
        if (key) {
          config[key] = value || '';
        }
      });
      
      return {
        success: true,
        scope,
        config
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to list configuration: ${error.message}`,
        scope
      };
    }
  }

  /**
   * Set up a basic configuration for the repository
   * @param userName - User name (optional, defaults to 'Sandbox Storage')
   * @param userEmail - User email (optional, defaults to 'sandbox@example.com')
   * @param additionalConfig - Additional configuration options (optional)
   * @returns Result of the operation
   */
  async setupBasicConfig(userName = 'Sandbox Storage', userEmail = 'sandbox@example.com', additionalConfig: Record<string, string> = {}): Promise<{ success: boolean; message: string }> {
    const config: GitConfig = {
      userName,
      userEmail,
      options: {
        'core.autocrlf': 'false', // Important for cross-platform compatibility
        'core.filemode': 'false', // Important for cross-platform compatibility
        ...additionalConfig
      }
    };
    
    return this.setConfig(config, 'local');
  }

  /**
   * Add a remote repository
   * @param name - Remote name (e.g., 'origin')
   * @param url - Remote repository URL
   * @returns Result of the operation
   */
  async addRemote(name: string, url: string): Promise<{ success: boolean; message: string; name?: string; url?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      await this.repo.addRemote(name, url);
      
      return {
        success: true,
        message: `Remote '${name}' added successfully`,
        name,
        url
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to add remote '${name}': ${error.message}`
      };
    }
  }

  /**
   * Remove a remote repository
   * @param name - Remote name to remove
   * @returns Result of the operation
   */
  async removeRemote(name: string): Promise<{ success: boolean; message: string; name?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      await this.repo.removeRemote(name);
      
      return {
        success: true,
        message: `Remote '${name}' removed successfully`,
        name
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to remove remote '${name}': ${error.message}`
      };
    }
  }

  /**
   * List all remote repositories
   * @returns Result containing the list of remotes
   */
  async listRemotes(): Promise<{ success: boolean; remotes: RemoteInfo[]; message?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      const remotes = await this.repo.getRemotes(true);
      
      return {
        success: true,
        remotes: remotes.map(remote => ({
          name: remote.name,
          refs: remote.refs.fetch,
          pushUrl: remote.refs.push
        }))
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to list remotes: ${error.message}`,
        remotes: []
      };
    }
  }

  /**
   * Push changes to a remote repository
   * @param remote - Remote name (defaults to 'origin')
   * @param branch - Branch to push (defaults to current branch)
   * @param options - Additional options
   * @returns Result of the operation
   */
  async push(remote = 'origin', branch = 'main', options: { force?: boolean; setUpstream?: boolean } = {}): Promise<{ success: boolean; message: string; remote?: string; branch?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      // Check if remote exists
      const remotes = await this.listRemotes();
      const remoteExists = remotes.remotes.some(r => r.name === remote);
      
      if (!remoteExists) {
        return {
          success: false,
          message: `Remote '${remote}' does not exist`
        };
      }

      // Get current branch if branch not specified
      if (!branch || branch === 'current') {
        try {
          const status = await this.repo.status();
          branch = status.current || 'main';
        } catch {
          branch = 'main';
        }
      }

      // Prepare push options
      const pushOptions: any = {};
      
      if (options.force) {
        pushOptions['--force'] = null;
      }
      
      // For first push, set upstream
      if (options.setUpstream !== false) {
        pushOptions['-u'] = null;
      }

      // Execute push
      await this.repo.push(remote, branch, pushOptions);
      
      return {
        success: true,
        message: `Successfully pushed to ${remote}/${branch}`,
        remote,
        branch
      };
    } catch (error: any) {
      // Handle specific errors
      if (error.message.includes('could not find remote') || error.message.includes('does not appear to be a git repository')) {
        return {
          success: false,
          message: `Remote '${remote}' does not exist or is not a valid git repository`
        };
      }
      
      if (error.message.includes('authentication failed')) {
        return {
          success: false,
          message: `Authentication failed. Please check your credentials.`
        };
      }
      
      return {
        success: false,
        message: `Failed to push to ${remote}/${branch}: ${error.message}`
      };
    }
  }

  /**
   * Pull changes from a remote repository
   * @param remote - Remote name (defaults to 'origin')
   * @param branch - Branch to pull from (defaults to current branch)
   * @param options - Additional options
   * @returns Result of the operation
   */
  async pull(remote = 'origin', branch = 'main', options: { allowUnrelatedHistories?: boolean } = {}): Promise<{ success: boolean; message: string; remote?: string; branch?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      // Check if remote exists
      const remotes = await this.listRemotes();
      const remoteExists = remotes.remotes.some(r => r.name === remote);
      
      if (!remoteExists) {
        return {
          success: false,
          message: `Remote '${remote}' does not exist`
        };
      }

      // Get current branch if branch not specified
      if (!branch || branch === 'current') {
        try {
          const status = await this.repo.status();
          branch = status.current || 'main';
        } catch {
          branch = 'main';
        }
      }

      // Prepare pull options
      const pullOptions: any = [];
      
      if (options.allowUnrelatedHistories) {
        pullOptions.push('--allow-unrelated-histories');
      }

      // Execute pull
      await this.repo.pull(remote, branch, pullOptions);
      
      return {
        success: true,
        message: `Successfully pulled from ${remote}/${branch}`,
        remote,
        branch
      };
    } catch (error: any) {
      // Handle specific errors
      if (error.message.includes('could not find remote')) {
        return {
          success: false,
          message: `Remote '${remote}' does not exist`
        };
      }
      
      if (error.message.includes('authentication failed')) {
        return {
          success: false,
          message: `Authentication failed. Please check your credentials.`
        };
      }
      
      if (error.message.includes('conflict')) {
        return {
          success: false,
          message: `Merge conflict occurred. Please resolve conflicts manually.`
        };
      }
      
      return {
        success: false,
        message: `Failed to pull from ${remote}/${branch}: ${error.message}`
      };
    }
  }

  /**
   * Fetch changes from a remote repository without merging
   * @param remote - Remote name (defaults to 'origin')
   * @param branch - Branch to fetch (defaults to 'main')
   * @param options - Additional options
   * @returns Result of the operation
   */
  async fetch(remote = 'origin', branch = 'main', options: { prune?: boolean } = {}): Promise<{ success: boolean; message: string; remote?: string; branch?: string }> {
    try {
      if (!this.repo) {
        throw new Error('Repository not initialized. Call initialize() first.');
      }
      
      // Check if remote exists
      const remotes = await this.listRemotes();
      const remoteExists = remotes.remotes.some(r => r.name === remote);
      
      if (!remoteExists) {
        return {
          success: false,
          message: `Remote '${remote}' does not exist`
        };
      }

      // Prepare fetch options
      const fetchOptions: any = {};
      
      if (options.prune) {
        fetchOptions['--prune'] = null;
      }

      // Execute fetch
      await this.repo.fetch(remote, branch, fetchOptions);
      
      return {
        success: true,
        message: `Successfully fetched from ${remote}/${branch}`,
        remote,
        branch
      };
    } catch (error: any) {
      // Handle specific errors
      if (error.message.includes('could not find remote')) {
        return {
          success: false,
          message: `Remote '${remote}' does not exist`
        };
      }
      
      if (error.message.includes('authentication failed')) {
        return {
          success: false,
          message: `Authentication failed. Please check your credentials.`
        };
      }
      
      return {
        success: false,
        message: `Failed to fetch from ${remote}/${branch}: ${error.message}`
      };
    }
  }

  /**
   * Clone a remote repository
   * @param url - Repository URL to clone
   * @param targetPath - Directory to clone into (optional)
   * @param options - Additional options
   * @returns Result of the operation
   */
  async clone(url: string, targetPath: string | null = null, options: { bare?: boolean; branch?: string; depth?: number } = {}): Promise<{ success: boolean; message: string; url?: string; path?: string }> {
    try {
      // Use provided target path or the current repo path
      const clonePath = targetPath || this.repoPath;
      
      // Clone the repository using simple-git
      const cloneOptions: any = {};
      
      if (options.bare) {
        cloneOptions['--bare'] = null;
      }
      
      if (options.branch) {
        cloneOptions['--branch'] = options.branch;
      }
      
      if (options.depth) {
        cloneOptions['--depth'] = options.depth.toString();
      }
      
      // Use simple-git's clone method
      const git = simpleGit();
      await git.clone(url, clonePath, cloneOptions);
      
      // Update the repoPath if we used the default path
      if (!targetPath) {
        this.repoPath = clonePath;
        this.repo = simpleGit(clonePath);
      }
      
      return {
        success: true,
        message: `Repository cloned successfully from ${url}`,
        url,
        path: clonePath
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to clone repository from ${url}: ${error.message}`
      };
    }
  }

  listFiles(): Promise<string[]> {
    return new Promise((resolve) => {
      try {
        const files: string[] = [];
        
        const traverse = (dir: string, relativePath = '') => {
          const items = fs.readdirSync(dir);
          
          items.forEach(item => {
            const itemPath = path.join(dir, item);
            const itemRelativePath = path.join(relativePath, item);
            
            if (fs.statSync(itemPath).isDirectory()) {
              traverse(itemPath, itemRelativePath);
            } else {
              files.push(itemRelativePath);
            }
          });
        };
        
        traverse(this.repoPath);
        
        // Filter out .git files
        resolve(files.filter(file => !file.startsWith('.git')));
      } catch (error) {
        resolve([]);
      }
    });
  }

  
}

export default Storage;