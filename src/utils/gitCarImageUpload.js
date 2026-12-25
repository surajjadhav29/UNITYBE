const fs = require('fs');
const path = require('path');
const os = require('os');
const { execFileSync, spawnSync } = require('child_process');
const {
  gitToken,
  gitRepoUrl,
  gitBranch,
  gitImagesPath,
  isGitImageUploadEnabled,
} = require('../config/env');

const CLONE_DIR = process.env.VERCEL
  ? path.join('/tmp', 'unitybe-git-repo')
  : path.join(os.tmpdir(), 'unitybe-git-repo');

function parseGitHubRepoUrl(url) {
  const trimmed = String(url).trim().replace(/\/$/, '');
  const match = trimmed.match(/github\.com[:/]([^/]+)\/([^/.]+)/i);
  if (!match) {
    throw new Error('GIT_REPO_URL must be a GitHub repository URL.');
  }
  return { owner: match[1], repo: match[2].replace(/\.git$/i, '') };
}

function authGitRemoteUrl(repoUrl, token) {
  const trimmed = repoUrl.trim();
  if (/^https:\/\//i.test(trimmed)) {
    return trimmed.replace(/^https:\/\//i, `https://x-access-token:${token}@`);
  }
  if (/^git@github\.com:/i.test(trimmed)) {
    const pathPart = trimmed.replace(/^git@github\.com:/i, '');
    return `https://x-access-token:${token}@github.com/${pathPart}`;
  }
  return trimmed;
}

function rawGitHubUrl(owner, repo, branch, fileRepoPath) {
  const normalized = fileRepoPath.replace(/\\/g, '/').replace(/^\/+/, '');
  return `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/${normalized}`;
}

function githubHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'Content-Type': 'application/json',
    'X-GitHub-Api-Version': '2022-11-28',
  };
}

function repoPathFromRawUrl(imageUrl) {
  try {
    const { owner, repo } = parseGitHubRepoUrl(gitRepoUrl());
    const branch = gitBranch();
    const prefix = `https://raw.githubusercontent.com/${owner}/${repo}/${branch}/`;
    if (!String(imageUrl).startsWith(prefix)) return null;
    return String(imageUrl).slice(prefix.length);
  } catch {
    return null;
  }
}

function gitAvailable() {
  const result = spawnSync('git', ['--version'], { encoding: 'utf8' });
  return result.status === 0;
}

function runGit(cwd, args) {
  const result = spawnSync('git', args, {
    cwd,
    encoding: 'utf8',
    env: process.env,
  });
  if (result.status !== 0) {
    const detail = (result.stderr || result.stdout || '').trim();
    throw new Error(detail || `git ${args.join(' ')} failed`);
  }
  return result.stdout;
}

function safeUnlink(filePath) {
  try {
    if (filePath && fs.existsSync(filePath)) fs.unlinkSync(filePath);
  } catch {
    /* ignore */
  }
}

async function pushViaGitClone(localFilePath, filename) {
  const repoUrl = gitRepoUrl();
  const branch = gitBranch();
  const token = gitToken();
  const { owner, repo } = parseGitHubRepoUrl(repoUrl);
  const authUrl = authGitRemoteUrl(repoUrl, token);
  const imagesPath = gitImagesPath();
  const repoRelative = `${imagesPath}/${filename}`.replace(/\\/g, '/');

  if (!fs.existsSync(path.join(CLONE_DIR, '.git'))) {
    if (fs.existsSync(CLONE_DIR)) {
      fs.rmSync(CLONE_DIR, { recursive: true, force: true });
    }
    fs.mkdirSync(path.dirname(CLONE_DIR), { recursive: true });
    execFileSync('git', ['clone', '--depth', '1', '--branch', branch, authUrl, CLONE_DIR], {
      stdio: 'pipe',
    });
  }

  runGit(CLONE_DIR, ['pull', '--rebase', 'origin', branch]);
  const destDir = path.join(CLONE_DIR, imagesPath);
  fs.mkdirSync(destDir, { recursive: true });
  fs.copyFileSync(localFilePath, path.join(destDir, filename));

  runGit(CLONE_DIR, ['add', repoRelative]);
  runGit(CLONE_DIR, [
    '-c',
    'user.email=unitybe@bots.local',
    '-c',
    'user.name=UNITYBE',
    'commit',
    '-m',
    `Add car image ${filename}`,
  ]);
  runGit(CLONE_DIR, ['push', 'origin', branch]);

  return rawGitHubUrl(owner, repo, branch, repoRelative);
}

async function pushViaGithubApi(localFilePath, filename) {
  const branch = gitBranch();
  const token = gitToken();
  const { owner, repo } = parseGitHubRepoUrl(gitRepoUrl());
  const imagesPath = gitImagesPath();
  const repoRelative = `${imagesPath}/${filename}`.replace(/\\/g, '/');
  const buffer = fs.readFileSync(localFilePath);
  const content = buffer.toString('base64');

  const headers = githubHeaders(token);
  const getRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(repoRelative)}?ref=${encodeURIComponent(branch)}`,
    { headers },
  );
  let sha;
  if (getRes.ok) {
    const existing = await getRes.json();
    sha = existing.sha;
  }

  const putRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(repoRelative)}`,
    {
      method: 'PUT',
      headers,
      body: JSON.stringify({
        message: `Add car image ${filename}`,
        content,
        branch,
        ...(sha ? { sha } : {}),
      }),
    },
  );

  const putBody = await putRes.json().catch(() => ({}));
  if (!putRes.ok) {
    throw new Error(putBody.message || `GitHub API upload failed (${putRes.status})`);
  }

  if (putBody.content?.download_url) {
    return putBody.content.download_url;
  }
  return rawGitHubUrl(owner, repo, branch, repoRelative);
}

async function pushCarImageFile(localFilePath) {
  const filename = path.basename(localFilePath);
  if (process.env.VERCEL || !gitAvailable()) {
    return pushViaGithubApi(localFilePath, filename);
  }
  try {
    return await pushViaGitClone(localFilePath, filename);
  } catch (err) {
    console.warn('[gitCarImageUpload] git push failed, using GitHub API:', err.message);
    return pushViaGithubApi(localFilePath, filename);
  }
}

async function deleteViaGithubApi(repoRelative) {
  const branch = gitBranch();
  const token = gitToken();
  const { owner, repo } = parseGitHubRepoUrl(gitRepoUrl());
  const headers = githubHeaders(token);
  const getRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(repoRelative)}?ref=${encodeURIComponent(branch)}`,
    { headers },
  );
  if (!getRes.ok) return false;
  const existing = await getRes.json();
  const delRes = await fetch(
    `https://api.github.com/repos/${owner}/${repo}/contents/${encodeURIComponent(repoRelative)}`,
    {
      method: 'DELETE',
      headers,
      body: JSON.stringify({
        message: `Remove car image ${path.basename(repoRelative)}`,
        sha: existing.sha,
        branch,
      }),
    },
  );
  return delRes.ok;
}

async function deleteViaGitClone(repoRelative) {
  const repoUrl = gitRepoUrl();
  const branch = gitBranch();
  const token = gitToken();
  const authUrl = authGitRemoteUrl(repoUrl, token);

  if (!fs.existsSync(path.join(CLONE_DIR, '.git'))) {
    return deleteViaGithubApi(repoRelative);
  }

  runGit(CLONE_DIR, ['pull', '--rebase', 'origin', branch]);
  const filePath = path.join(CLONE_DIR, repoRelative);
  if (!fs.existsSync(filePath)) return false;

  runGit(CLONE_DIR, ['rm', repoRelative]);
  runGit(CLONE_DIR, [
    '-c',
    'user.email=unitybe@bots.local',
    '-c',
    'user.name=UNITYBE',
    'commit',
    '-m',
    `Remove car image ${path.basename(repoRelative)}`,
  ]);
  runGit(CLONE_DIR, ['push', 'origin', branch]);
  return true;
}

async function deleteCarImageFromGit(imageUrl) {
  if (!isGitImageUploadEnabled()) return;
  const repoRelative = repoPathFromRawUrl(imageUrl);
  if (!repoRelative) return;

  try {
    if (process.env.VERCEL || !gitAvailable()) {
      await deleteViaGithubApi(repoRelative);
      return;
    }
    try {
      await deleteViaGitClone(repoRelative);
    } catch {
      await deleteViaGithubApi(repoRelative);
    }
  } catch (err) {
    console.warn('[gitCarImageUpload] delete failed:', err.message);
  }
}

async function deleteCarImagesFromGit(imageUrls) {
  if (!imageUrls?.length) return;
  for (const url of imageUrls) {
    await deleteCarImageFromGit(url);
  }
}

function dedupeImageUrls(urls) {
  const seen = new Set();
  const out = [];
  for (const raw of urls) {
    const url = String(raw).trim();
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

function parseImagesFromBody(body, uploadedUrls) {
  const uploaded = Array.isArray(uploadedUrls) ? uploadedUrls : [];
  let fromBody = [];

  if (body.images != null) {
    if (typeof body.images === 'string') {
      const trimmed = body.images.trim();
      if (trimmed.startsWith('[')) {
        try {
          const parsed = JSON.parse(trimmed);
          if (Array.isArray(parsed)) fromBody = parsed.map(String);
        } catch {
          /* ignore */
        }
      } else if (trimmed) {
        fromBody = [trimmed];
      }
    } else if (Array.isArray(body.images)) {
      fromBody = body.images.map(String);
    }
  }

  if (!fromBody.length && body.image != null && String(body.image).trim()) {
    fromBody = [String(body.image).trim()];
  }

  return dedupeImageUrls([...fromBody, ...uploaded]);
}

async function resolveUploadedImageUrls(files) {
  if (!files?.length) return [];

  if (!isGitImageUploadEnabled()) {
    return files.map((f) => `/uploads/cars/${f.filename}`);
  }

  const urls = [];
  for (const file of files) {
    try {
      const url = await pushCarImageFile(file.path);
      urls.push(url);
    } finally {
      safeUnlink(file.path);
    }
  }
  return urls;
}

module.exports = {
  resolveUploadedImageUrls,
  parseImagesFromBody,
  deleteCarImagesFromGit,
  pushCarImageFile,
  rawGitHubUrl,
  parseGitHubRepoUrl,
};