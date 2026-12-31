"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { FaHistory } from "react-icons/fa";
import { LINK_CLASSES } from "@tina/tinamarkdownStyles/linkClasses";
import { formatDate } from "./formatDate";
import { getRelativeTime } from "./timeUtils";

const REPO = "SSWConsulting/SSW.Products";
const LINE_LAYOUT = "flex md:flex-row flex-col md:items-center gap-2";

interface GitHubCommit {
  commit: { author: { name: string; date: string } };
}

// The reader's browser asks GitHub's public API directly: no token of ours and
// no endpoint of ours, so nobody can spend our rate limit. GitHub allows each
// IP 60 calls an hour; past that the line just doesn't show.
// Newest first, so [0] is the latest commit and the last of up to 100 stands
// in for when the file was created.
async function fetchCommits(path: string): Promise<GitHubCommit[]> {
  const params = new URLSearchParams({ path, per_page: "100" });
  const response = await fetch(`https://api.github.com/repos/${REPO}/commits?${params}`, {
    headers: { Accept: "application/vnd.github.v3+json" },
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
export default function GitHubMetadata({ path, className = "" }: GitHubMetadataProps) {
  const { data: commits = [], isPending } = useQuery({
    queryKey: ["github-commits", path],
    queryFn: () => fetchCommits(path),
    // A failure is usually the hourly limit, which retrying only makes worse.
    retry: false,
    staleTime: Infinity,
  });

  // Hold the line's height so the doc doesn't jump down when it appears.
  if (isPending) {
    return (
      <div className={className} aria-hidden="true">
        <div className={LINE_LAYOUT}>
          <span>&nbsp;</span>
          <span>&nbsp;</span>
        </div>
      </div>
    );
  }

  const latestCommit = commits[0];
  if (!latestCommit) {
    return null;
  }

  const lastUpdatedDate = latestCommit.commit.author.date;
  const createdDate = commits[commits.length - 1].commit.author.date;
  const tooltipContent = `Created ${formatDate(createdDate)}\nLast updated ${formatDate(lastUpdatedDate)}`;

  return (
    <div className={className}>
      <div className={LINE_LAYOUT}>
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
