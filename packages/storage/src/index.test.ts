import { describe, it, expect, beforeAll, afterAll } from 'bun:test';
import * as fs from 'fs';
import * as path from 'path';
import * as os from 'os';
import SandboxStorage from './index';

describe('SandboxStorage', () => {
  let tempDir: string;
  let storage: SandboxStorage;

  beforeAll(async () => {
    // Create a temporary directory for testing
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'storage-test-'));
    storage = new SandboxStorage(tempDir);
    
    // Initialize the repository
    await storage.initialize();
    
    // Set up basic config for testing
    await storage.setupBasicConfig('Test User', 'test@example.com');
  });

  afterAll(() => {
    // Clean up the temporary directory
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('should initialize a repository', async () => {
    expect(fs.existsSync(path.join(tempDir, '.git'))).toBe(true);
  });

  it('should add a file', async () => {
    const result = await storage.addFile('test.txt', 'Hello, world!');
    expect(result.success).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'test.txt'))).toBe(true);
  });

  it('should read a file', async () => {
    const result = await storage.getFile('test.txt');
    expect(result.success).toBe(true);
    expect(result.content).toBe('Hello, world!');
  });

  it('should update a file', async () => {
    const result = await storage.updateFile('test.txt', 'Updated content');
    expect(result.success).toBe(true);
    
    const readResult = await storage.getFile('test.txt');
    expect(readResult.content).toBe('Updated content');
  });

  it('should commit changes', async () => {
    const result = await storage.commit('Initial commit');
    expect(result.success).toBe(true);
  });

  it('should get repository status', async () => {
    const status = await storage.getStatus();
    expect(status.clean).toBe(true);
  });

  it('should get file history', async () => {
    const history = await storage.getHistory('test.txt');
    expect(history.length).toBeGreaterThan(0);
    expect(history[0].message).toBe('Initial commit');
  });

  it('should delete a file', async () => {
    const result = await storage.deleteFile('test.txt');
    expect(result.success).toBe(true);
    expect(fs.existsSync(path.join(tempDir, 'test.txt'))).toBe(false);
  });

  it('should list files', async () => {
    // Add a few files
    await storage.addFile('file1.txt', 'Content 1');
    await storage.addFile('file2.txt', 'Content 2');
    await storage.commit('Added test files');
    
    const files = await storage.listFiles();
    expect(files.length).toBeGreaterThanOrEqual(2);
    expect(files.some(f => f === 'file1.txt')).toBe(true);
    expect(files.some(f => f === 'file2.txt')).toBe(true);
  });
});