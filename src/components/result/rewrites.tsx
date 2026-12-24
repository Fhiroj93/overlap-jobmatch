import { CopyButton } from "@/components/shared/copy-button";
import { Marked } from "@/components/shared/marked";
import type { Rewrite } from "@/lib/match/rewrite";

/** The same skill under two names. A recruiter who searches for their word does not find yours. */
export function Rewrites({ rewrites }: { rewrites: readonly Rewrite[] }) {
  if (!rewrites.length) return null;
  return (
    <div className="rewrites">
      <h3 className="mid">Say it their way</h3>
      <p className="lead">You both mean the same thing, but you use another word. Someone who searches résumés for their word will not find yours.</p>
      <ul>
        {rewrites.map((rewrite) => (
          <li key={rewrite.id} className="rewrite">
            <p className="rewrite-words">
              <span className="rewrite-mine">{rewrite.mine}</span>
              <span className="rewrite-theirs">{rewrite.theirs}</span>
              <span className="sr-only">Your word, then their word.</span>
            </p>
            {rewrite.after ? (
              <div className="rewrite-line">
                <p className="sheet">
                  <Marked text={rewrite.after} words={[`${rewrite.theirs} (${rewrite.mine})`]} />
                </p>
                <CopyButton text={rewrite.after}>Copy the line</CopyButton>
              </div>
            ) : (
              <div className="rewrite-line">
                <p className="lead">Add “{rewrite.theirs}” to your skills list. Your line that shows it can stay as it is.</p>
                <CopyButton text={rewrite.theirs}>Copy the word</CopyButton>
              </div>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}
