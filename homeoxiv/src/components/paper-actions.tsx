import { MessageSquare } from "lucide-react";
import { shareText } from "@/lib/blurb";
import { citations } from "@/lib/cite";
import { num, plural } from "@/lib/format";
import type { Activity } from "@/lib/social";
import type { Paper } from "@/lib/types";
import { StarButton } from "./client";
import { ToDiscussion } from "./panels";
import { CiteMenu, ShareMenu } from "./share";

/** One row of buttons in the header of a paper, which a phone keeps at the bottom of the screen. */
export const PaperActions = ({ paper: p, activity, signedIn }: { paper: Paper; activity: Activity; signedIn: boolean }) => <div className="actions" role="group" aria-label="Star, cite, share or discuss this paper">
  {/* A retracted paper takes no new stars. One given before can still be taken back. */}
  {(!p.isRetracted || activity.starred) && <StarButton big id={p.id} count={activity.stars} initial={activity.starred} signedIn={signedIn} />}
  <CiteMenu id={p.id} texts={citations(p)} retracted={p.isRetracted} trial={!!p.retractedTrial} /><ShareMenu id={p.id} title={`${p.isRetracted ? "[Retracted] " : ""}${p.title}`} doi={p.doi} text={shareText(p)} />
  <ToDiscussion label={activity.comments ? `Discussion, ${plural(activity.comments, "comment")}` : "Discussion"}><MessageSquare size={15} aria-hidden /><span>Discussion{activity.comments > 0 && <span className="tabular-nums"> {num(activity.comments)}</span>}</span></ToDiscussion>
</div>;
