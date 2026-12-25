import { marks, type Term } from "@/lib/find";

/** Text with the words of a search marked in it. */
export const Marked = ({ text, terms }: { text: string; terms?: Term[] }) => (terms?.length ? <>{marks(text, terms).map((m, i) => (m.hit ? <mark key={i} className="rounded-xs bg-mark text-ink">{m.text}</mark> : m.text))}</> : <>{text}</>);
