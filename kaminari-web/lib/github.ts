export interface GitHubAsset {
  id: number;
  name: string;
  size: number;
  browser_download_url: string;
  content_type?: string;
  digest?: string | null;
}

export interface GitHubRelease {
  id: number;
  tag_name: string;
  name: string | null;
  body: string | null;
  draft: boolean;
  prerelease: boolean;
  created_at: string;
  published_at: string | null;
  html_url: string;
  assets: GitHubAsset[];
}

export interface RepoConfig {
  owner: string;
  repo: string;
  repoUrl: string;
  releasesUrl: string;
  changelogUrl: string;
}

export interface GitHubFetchResult {
  status: "ok" | "empty" | "error";
  config: RepoConfig;
  releases: GitHubRelease[];
  errorMessage: string | null;
}

export function getRepoConfig(): RepoConfig {
  const owner = process.env.GITHUB_REPO_OWNER?.trim() || "lannwyd";
  const repo = process.env.GITHUB_REPO_NAME?.trim() || "kaminari";
  const repoUrl = `https://github.com/${owner}/${repo}`;
  return {
    owner,
    repo,
    repoUrl,
    releasesUrl: `${repoUrl}/releases`,
    changelogUrl: `${repoUrl}/blob/main/CHANGELOG.md`,
  };
}

export async function fetchGitHubReleases(): Promise<GitHubFetchResult> {
  const config = getRepoConfig();
  const url = `https://api.github.com/repos/${encodeURIComponent(config.owner)}/${encodeURIComponent(config.repo)}/releases?per_page=20`;

  const headers: Record<string, string> = {
    Accept: "application/vnd.github+json",
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "kaminari-web-distribution",
  };

  // Server-only optional token — never exposed to client bundles
  const token = process.env.GITHUB_TOKEN?.trim();
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(url, {
      headers,
      next: { revalidate: 300 },
    });

    if (response.status === 404) {
      return {
        status: "empty",
        config,
        releases: [],
        errorMessage: "No public GitHub releases are published for this repository yet.",
      };
    }

    if (!response.ok) {
      const rateRemaining = response.headers.get("x-ratelimit-remaining");
      const msg =
        (response.status === 403 || response.status === 429) && rateRemaining === "0"
          ? "GitHub API rate limit reached temporarily. Check releases directly on GitHub."
          : `GitHub API returned status ${response.status}.`;
      return {
        status: "error",
        config,
        releases: [],
        errorMessage: msg,
      };
    }

    const raw = (await response.json()) as unknown;
    if (!Array.isArray(raw)) {
      return {
        status: "error",
        config,
        releases: [],
        errorMessage: "Unexpected response format from GitHub Releases API.",
      };
    }

    const published = (raw as GitHubRelease[]).filter((r) => !r.draft);
    if (published.length === 0) {
      return {
        status: "empty",
        config,
        releases: [],
        errorMessage: "No published GitHub releases were found yet.",
      };
    }

    return {
      status: "ok",
      config,
      releases: published,
      errorMessage: null,
    };
  } catch (err) {
    return {
      status: "error",
      config,
      releases: [],
      errorMessage: err instanceof Error ? err.message : "Could not reach GitHub Releases API.",
    };
  }
}
