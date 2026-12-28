import Link from "next/link";
import { FaHistory } from "react-icons/fa";
import { LINK_CLASSES } from "@tina/tinamarkdownStyles/linkClasses";
import { formatDate } from "./formatDate";
import { getRelativeTime } from "./timeUtils";

const REPO = "SSWConsulting/SSW.Products";
// Matches the docs page's revalidate, so the line is as fresh as the page.
const REVALIDATE_SECONDS = 3600;
// The page streams without this line, so a slow GitHub only drops the line.
const TIMEOUT_MS = 3000;

interface GitHubCommit {
  commit: { author: { name: string; date: string } };
}

// Commits that touched `path`, newest first. Fetched while the docs page
// renders, so only the paths of real docs ever reach GitHub.
async function fetchCommits(path: string, perPage: number): Promise<GitHubCommit[]> {
  const params = new URLSearchParams({ path, per_page: String(perPage) });
  const response = await fetch(`https://api.github.com/repos/${REPO}/commits?${params}`, {
    headers: {
      Accept: "application/vnd.github.v3+json",
      "User-Agent": "SSW.Products-Docs/1.0",
      ...(process.env.GITHUB_STAR_TOKEN && {
        Authorization: `Bearer ${process.env.GITHUB_STAR_TOKEN}`,
      }),
    },
    next: { revalidate: REVALIDATE_SECONDS },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (!response.ok) {
    throw new Error(`GitHub API error: ${response.status}`);
  }
  return response.json();
}

interface GitHubMetadataProps {
  /** The file's path in the repo, e.g. a Tina doc's id */
  path: string;
  className?: string;
}

/** "Last updated by …" line with a link to the file's history on GitHub. */
export default async function GitHubMetadata({ path, className = "" }: GitHubMetadataProps) {
  let latestCommit: GitHubCommit | undefined;
  let firstCommit: GitHubCommit | undefined;
  try {
    // The oldest of the last 100 commits stands in for the file's creation;
    // without it the line still shows, just with no "Created" date.
    const [latest, history] = await Promise.all([
      fetchCommits(path, 1),
      fetchCommits(path, 100).catch(() => []),
    ]);
    latestCommit = latest[0];
    firstCommit = history.at(-1);
  } catch (error) {
    console.error("Error fetching GitHub metadata:", error);
  }

  if (!latestCommit) {
    return null;
  }

  const lastUpdatedDate = latestCommit.commit.author.date;
  const createdDate = firstCommit?.commit.author.date;
  const tooltipContent = createdDate
    ? `Created ${formatDate(createdDate)}\nLast updated ${formatDate(lastUpdatedDate)}`
    : `Last updated ${formatDate(lastUpdatedDate)}`;

  return (
    <div className={className}>
      <div className="flex md:flex-row flex-col md:items-center gap-2">
        <span>
          Last updated by{" "}
          <span className="font-bold text-white">{latestCommit.commit.author.name}</span>
          {` ${getRelativeTime(lastUpdatedDate)} -`}
        </span>
        <div className="relative group">
          <Link
            href={`https://github.com/${REPO}/commits/main/${path}`}
            target="_blank"
            title={tooltipContent}
            rel="noopener noreferrer"
            className={`${LINK_CLASSES} flex flex-row items-center gap-1.5`}
          >
            See history
            <FaHistory className="w-3 h-3" />
          </Link>
        </div>
      </div>
    </div>
  );
}
