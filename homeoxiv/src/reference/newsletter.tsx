import Link from "@/components/link";
import { NOTE_BY_ID } from "./data";
import { Ext, Prose, ReviewLine, Title } from "./ui";
import { Specimen } from "./repertory";

export const ISSUES = [{ no: 1, date: "2026-12-25", title: "What you may post online, and a rubric put to the test", summary: "The Commission’s circular on social media, the Bombay High Court’s ruling on the CCMP course, and a study of 2,065 patients with knee pain." }];
const CIRCULAR = "https://nch.org.in/upload/NCH%28BERH%29%20Circular%2029.01.2026.pdf";
const RULES = "https://nch.org.in/upload/professional_conduct_etiquette_and_code_of_ethics_compressed.pdf";

const NEWS = [
  { date: "21 December", title: "Bombay High Court strikes down the CCMP route to modern medicine", what: "Maharashtra let homeopaths prescribe modern medicines after a one-year certificate, the CCMP. The court held that the State had no power to pass that law. The ruling is on hold until 31 January 2027, and the State’s homoeopathy council says it will go to the Supreme Court.", why: "If you hold the certificate or have paid for the course, the next five weeks matter. According to the report, the court left registration in homeopathy itself untouched.", source: "Medical Dialogues", url: "https://medicaldialogues.in/news/health/doctors/bombay-hc-strikes-down-law-allowing-homeopaths-to-practice-allopathy-after-ccmp-orders-medical-council-to-shut-registration-portal-185767" },
  { date: "9 December", title: "Awards for BHMS students, and a week of clinical training for 500", what: "The National Commission approved yearly awards for 20 BHMS students and a five-day residential skills programme for 500 final-year students and interns. It also set up committees to plan an e-library. That has no launch date.", why: "Final-year students should watch for the call for the residential programme.", source: "Press Information Bureau", url: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2347394&reg=48&lang=1" },
  { date: "27 November", title: "The ethics code is up for review", what: "A committee of the Commission met for the first time to look at changes to the 2022 code of ethics and to the rules on the national register.", why: "These are the rules behind our lead story. What you may say online could change again.", source: "National Commission for Homoeopathy", url: "https://nch.org.in/media-corner" },
];
const BRIEFLY = [
  { text: "Every homeopathic college in India is to be rated, under an agreement between the Commission and the Quality Council of India.", source: "NCH, 16 December", url: "https://nch.org.in/media-corner" },
  { text: "Two centres for training teachers were agreed, one with the West Bengal University of Health Sciences and one with the National Institute of Homoeopathy at Narela, Delhi.", source: "NCH, 11 December", url: "https://nch.org.in/media-corner" },
  { text: "President Droupadi Murmu asked homeopathy for multicentre studies and open reporting, at a convention in Bhubaneswar.", source: "All India Radio, 25 November", url: "https://newsonair.gov.in/president-calls-for-strengthening-scientific-research-evidence-based-evaluation-to-enhance-credibility-of-homoeopathy/" },
];

export function SignUpNote() {
  return <p className="max-w-[60ch] rounded-xl border border-dashed border-rule-strong px-4 py-3 text-soft"><strong className="text-ink">Email is not connected yet.</strong> There is nowhere to sign up for now, so we are not asking for your address. Read the issues here.</p>;
}

export function NewsletterHome() {
  return <>
    <Title lead="One paper explained, the news that affects your practice or your degree, one rubric and one exam question. Every item has a source.">The HomeoXiv letter</Title>
    <SignUpNote />
    <ol className="mt-8">{ISSUES.map((i) => <li key={i.no} className="grid gap-x-10 border-t-2 border-ink py-6 sm:grid-cols-[7rem_minmax(0,1fr)]"><p className="font-display text-5xl leading-none font-semibold text-green" aria-hidden>{i.no}</p><div><p className="text-sm text-muted">Issue {i.no}, 25 December 2026</p><h2 className="mt-1 max-w-[28ch] font-display text-[1.75rem] leading-tight font-semibold"><Link href={`/newsletter/${i.no}`} className="hover:text-green">{i.title}</Link></h2><p className="mt-2 max-w-[62ch] font-read text-[1.125rem] text-soft">{i.summary}</p></div></li>)}</ol>
  </>;
}

const H = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="max-w-[26ch] font-display text-[2rem] leading-[1.1] font-semibold">{children}</h2>;
const Block = ({ kicker, children }: { kicker: string; children: React.ReactNode }) => <section className="border-t-2 border-ink py-8 lg:grid lg:grid-cols-[11rem_minmax(0,1fr)] lg:gap-10"><p className="mb-3 font-bold text-green">{kicker}</p><div className="min-w-0">{children}</div></section>;

export function IssueOne() {
  const paper = NOTE_BY_ID.get("knee-ascending-rubric-2026")!;
  return <article>
    <Title lead={ISSUES[0].summary}>{ISSUES[0].title}</Title>
    <p className="-mt-2 mb-8 text-sm text-muted">Issue 1, 25 December 2026</p>
    <Block kicker="The lead"><H id="lead">Your Instagram is now an ethics matter</H>
      <Prose>
        <p className="mt-3">On 29 January 2026 the ethics board of the National Commission for Homoeopathy sent a <Ext href={CIRCULAR}>circular</Ext> to every registered homeopath in India. It took effect the same day. Among other things, it lists what you may not do online.</p>
        <h3>What it rules out</h3>
        <ul><li>“False, misleading, exaggerated, or guaranteed cure claims”</li><li>Treatment advice through posts, reels, comments, direct messages or live sessions, whether it is general or meant for one person</li><li>Testimonials, emotional patient stories and before-and-after photos used in place of data</li><li>A case report that identifies the patient, unless you have written consent</li><li>Calling yourself a specialist without the listed qualification</li></ul>
        <h3>What you can still do</h3>
        <p>The circular has no list of what is allowed. For that you need the <Ext href={RULES}>2022 code of ethics</Ext>. It lets you write in the media under your own name on health and hygiene, and give public talks, as long as you do so “without suggesting specific treatment or prescription”. You may announce that you have started practice or changed address. You may publish a case if nobody could tell who the patient is.</p>
        <h3>What it can cost</h3>
        <p>Your registration can be suspended or cancelled. The circular adds that not knowing the rules is no defence, and neither is saying that everyone does it.</p>
        <p>So go through your last twenty posts. Take down the ones that name a remedy for a complaint, promise a result or show a patient’s face. If you are unsure about one, ask your State council. This is a summary and not legal advice.</p>
      </Prose></Block>
    <Block kicker="One paper"><H id="paper">Kent’s knee rubric meets 2,065 patients</H>
      <Prose>
        <p className="mt-3">Kent lists 12 remedies for knee pain on climbing stairs. Are they the ones patients improve on? Researchers at a homeopathic hospital in India followed 2,065 adults with long-term knee pain to find out.</p>
        <p>They used a likelihood ratio. It compares how often a symptom turns up in people who improved on a remedy with how often it turns up in everyone else. At 1, the symptom tells you nothing.</p>
        <p>Badiaga came out highest, at 6.4. Rhus toxicodendron, which Kent does not list here, came out at 1.6. Carbo vegetabilis is in italics in Kent, but the numbers did not support it.</p>
        <p><strong>The catch:</strong> every patient was treated and nobody had a placebo, so the study cannot say whether any remedy caused the improvement. And if prescribers were already using Kent to choose, some of the link was built in from the start.</p>
        <p>We read only the abstract. <Link className="link" href={`/notes/${paper.id}`}>Read our note</Link> or <Link className="link" href="/repertory?open=extremities-25755">open the rubric and count the 12</Link>.</p>
      </Prose></Block>
    <Block kicker="News"><H id="news">Three things that affect you</H>
      <ul className="mt-4 max-w-[72ch]">{NEWS.map((n) => <li key={n.title} className="border-t border-rule py-5 first:border-0 first:pt-0"><p className="text-sm text-muted">{n.date}</p><h3 className="font-display text-[1.375rem] leading-snug font-semibold">{n.title}</h3><p className="mt-1.5 font-read text-[1.125rem] leading-relaxed">{n.what}</p><p className="mt-1.5 font-read text-[1.125rem] leading-relaxed"><strong>Why it matters:</strong> {n.why}</p><p className="mt-1.5 text-sm"><Ext href={n.url}>{n.source}</Ext></p></li>)}</ul>
      <h3 className="mt-4 font-display text-[1.375rem] font-semibold">Also this month</h3>
      <ul className="mt-2 max-w-[72ch] space-y-3 font-read text-[1.125rem]">{BRIEFLY.map((b) => <li key={b.text}>{b.text} <span className="font-sans text-sm"><Ext href={b.url}>{b.source}</Ext></span></li>)}</ul></Block>
    <Block kicker="One rubric"><H id="rubric">Don’t tell me it will be all right</H>
      <Prose><p className="mt-3">Some people soften when you comfort them. Others get cross. Kent has a rubric for the second kind, with 18 remedies. Four are in bold: Ignatia, Natrum muriaticum, Sepia and Silicea.</p></Prose>
      <div className="my-5 max-w-[40rem]"><Specimen /></div>
      <Prose><p>Boericke puts it in plain words under Natrum muriaticum, where consolation is on the list of what makes things worse. <Link className="link" href="/compare?a=nat-m&b=sep">Put Natrum muriaticum and Sepia side by side</Link>.</p></Prose></Block>
    <Block kicker="One exam question"><H id="question">A symptom has a likelihood ratio of 1. What does it tell you about the remedy?</H>
      <ol className="mt-4 max-w-[60ch] list-[upper-alpha] space-y-2 pl-7 font-read text-[1.125rem]"><li>The remedy is strongly indicated</li><li>The remedy is ruled out</li><li>Nothing: it is as common in those who did well on the remedy as in those who did not</li><li>The symptom occurs in 1 per cent of patients</li></ol>
      <details className="mt-4 max-w-[60ch] rounded-xl border border-rule-strong bg-card px-4 py-3"><summary className="list-none font-bold text-green">Show the answer</summary><p className="mt-2 font-read text-[1.125rem]"><strong>C.</strong> Above 1, the symptom points towards the remedy. Below 1, it points away. A ratio near 1 is no help either way, however large the type in the repertory.</p></details></Block>
    <SignUpNote />
    <div className="mt-10"><ReviewLine source="Linked beside each item" /></div>
  </article>;
}
