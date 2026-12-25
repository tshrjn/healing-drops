import { MessageSquare } from "lucide-react";
import { ama, apa, bibtex, ris } from "@/lib/cite";
import { num, paperHref, plural } from "@/lib/format";
import type { Activity } from "@/lib/social";
import type { Paper } from "@/lib/types";
import { CiteMenu, CopyLink, ShareButton, StarButton } from "./client";
import { ToDiscussion } from "./panels";

/** One row of buttons in the header of a paper, which a phone keeps at the bottom of the screen. */
export const PaperActions = ({ paper: p, activity, signedIn }: { paper: Paper; activity: Activity; signedIn: boolean }) => <div className="actions" role="group" aria-label="Star, cite, share or discuss this paper">
  {/* A retracted paper takes no new stars. One given before can still be taken back. */}
  {(!p.isRetracted || activity.starred) && <StarButton big id={p.id} count={activity.stars} initial={activity.starred} signedIn={signedIn} />}
  <CiteMenu path={paperHref(p.id)} apa={apa(p)} ama={ama(p)} bibtex={bibtex(p)} ris={ris(p)} retracted={p.isRetracted} /><CopyLink big path={paperHref(p.id)} /><ShareButton path={paperHref(p.id)} title={p.title} />
  <ToDiscussion label={activity.comments ? `Discussion, ${plural(activity.comments, "comment")}` : "Discussion"}><MessageSquare size={15} aria-hidden /><span>Discussion{activity.comments > 0 && <span className="tabular-nums"> {num(activity.comments)}</span>}</span></ToDiscussion>
</div>;
