import Link from "@/components/link";
import { BRAND } from "@/lib/brand";
import { num } from "@/lib/format";
import { RUBRIC_COUNT } from "./chapters";
import { NOTES } from "./data";
import { Ext, Prose, Title } from "./ui";

const BODIES = [
  { who: "European Academies’ Science Advisory Council", year: 2017, quote: "there are no known diseases for which there is robust, reproducible evidence", text: "The academies said that any benefit seen in the clinic can be explained by the placebo effect. They also warned that relying on homeopathy can delay proper medical care.", url: "https://www.interacademies.org/sites/default/files/2020-04/easac_homepathy_statement_web_final.pdf" },
  { who: "National Health and Medical Research Council, Australia", year: 2015, quote: "no health conditions for which there is reliable evidence that homeopathy is effective", text: "The council advised against using it for conditions that are chronic, serious or could become serious. A complaint about how the review was done went to the Commonwealth Ombudsman, who made no adverse findings in 2023.", url: "https://apo.org.au/node/53563" },
  { who: "House of Commons Science and Technology Committee, UK", year: 2010, quote: "the evidence base shows that homeopathy is not efficacious", text: "The committee added that this means no better than placebo, and asked the NHS to stop paying for it.", url: "https://webtest.parliament.uk/business/news/news-by-year/2010/02/mps-urge-government-to-withdraw-nhs-funding-of-homeopathy" },
  { who: "NHS England", year: 2017, quote: "no clear or robust evidence to support its use", text: "Homeopathy went on the list of items that family doctors should not routinely prescribe.", url: "https://www.england.nhs.uk/2017/11/presc" },
];

export function Evidence() {
  const n = (r: string) => NOTES.filter((x) => x.result === r).length;
  return <>
    <Title lead="We run a homeopathy reference, so you should hear this from us first.">What the evidence says</Title>
    <p className="max-w-[34ch] border-l-4 border-green pl-5 font-display text-[1.5rem] leading-snug font-medium sm:text-[1.75rem]">The scientific consensus is that homeopathic medicines have not been shown to work better than placebo for any health condition.</p>
    <Prose>
      <h2>Who says so</h2>
      <div className="space-y-6">{BODIES.map((b) => <section key={b.who} className="border-t border-rule pt-4"><h3 className="!pt-0 !text-lg">{b.who}, {b.year}</h3><blockquote className="mt-1 text-[1.25rem] leading-snug italic">“{b.quote}”</blockquote><p className="mt-1.5">{b.text} <Ext href={b.url}>Read it</Ext></p></section>)}</div>
      <h2>Where people disagree</h2>
      <p>Some reviews of trials report a small average effect in favour of homeopathy. Several were led by researchers who work in the field or were paid for by groups that support it, and their own authors warn that many of the trials were weak. When only the stronger trials are counted, the effect tends to shrink or disappear.</p>
      <p>You can read both sides here: <Link className="link" href="/notes/linde-1997">Linde 1997</Link>, <Link className="link" href="/notes/shang-2005">Shang 2005</Link>, <Link className="link" href="/notes/mathie-2014">Mathie 2014</Link>, <Link className="link" href="/notes/gartlehner-2022">Gartlehner 2022</Link> and <Link className="link" href="/notes/hamre-2023">Hamre 2023</Link>.</p>
      <h2>The problem of dilution</h2>
      <p>Many homeopathic medicines are diluted so far that not one molecule of the starting substance is likely to be left. No accepted mechanism in physics, chemistry or biology explains how such a preparation could act on the body.</p>
      <h2>What Indian law says</h2>
      <p>India recognises homeopathy as a system of medicine, and the <Ext href="https://nch.org.in/about-us">National Commission for Homoeopathy</Ext> regulates colleges and practitioners under an Act of 2020. That settles who may practise it. It is not a finding that the medicines work.</p>
      <h2>If you are unwell</h2>
      <p>See a doctor. Do not stop or put off a treatment you have been prescribed because of anything on this site. That matters most for infections, cancer, diabetes, heart disease, asthma, pregnancy and sick children.</p>
      <h2>Then why build this?</h2>
      <p>Because students are examined on these books, practitioners use them, and historians study them. They deserve a reference that shows its sources. And because anyone reading about a remedy should be able to see, on the same page, whether a trial has tested it.</p>
      <p>We have summarised {NOTES.length} papers so far, {NOTES.filter((x) => x.read === "abstract").length} of them from the abstract only. Of the {NOTES.length}, {n("no-difference")} found no clear difference, {n("mixed")} were mixed or uncertain and {n("favours")} reported a benefit. The other {n("other")} did not test a treatment. We chose these papers by hand, so the split is not a measure of the whole field. <Link className="link" href="/notes">See them all</Link>.</p>
    </Prose>
  </>;
}

export function Policy() {
  return <>
    <Title lead="Where the words come from, how we checked them, and what has not been checked.">How we make this reference</Title>
    <Prose>
      <h2>Two old books</h2>
      <p>The remedy pages use William Boericke’s <cite>Pocket Manual of Homœopathic Materia Medica</cite>. The rubrics come from James Tyler Kent’s <cite>Repertory of the Homœopathic Materia Medica</cite>. Both are old enough to be out of copyright, and we use them as historical documents. Newer repertories are still under copyright, so nothing from them is here.</p>
      <h2>How we checked Boericke</h2>
      <p>We started from the transcription in the open-source <Ext href="https://github.com/nondeterministic/oorep">OOREP project</Ext>. Then we ran text recognition twice over <Ext href="https://archive.org/details/in.ernet.dli.2015.125811">a scan of the 1922 edition</Ext> and compared every sentence. About nine in ten matched. We corrected 14 slips, and marked the sentences the scan does not have.</p>
      <p>We left out the sections on dosage and any line that tells a reader how much to take. This is a study text, not a prescribing guide.</p>
      <h2>How we built the repertory</h2>
      <p>The remedy lists and grades come from a digital edition of Kent in German, prepared for OOREP. We matched it to English wording from OOREP’s Repertorium Publicum by comparing the remedies in each rubric. That gave us {num(RUBRIC_COUNT)} of about 68,000 rubrics. Where we could not match one with confidence, we left it out.</p>
      <p>Then we checked 26 pages of the 1897 first edition, held by the <Ext href="https://archive.org/details/b20416234_001">Wellcome Library</Ext>. On those pages, 92 per cent of the printed remedies were in our lists. The rest are partly differences between editions and partly reading errors. We had no free scan of a later edition, so the grades have not been checked against print.</p>
      <p>The rubric data are published under the <Ext href="https://www.gnu.org/licenses/gpl-3.0.html">GNU General Public License, version 3</Ext>. You may reuse them on the same terms. The credit goes to Vladimir Polony for Repertorium Publicum and to the Bildungswerk für therapeutische Berufe and Joscha Körschgen for the German Kent.</p>
      <h2>How we write about papers</h2>
      <p>Each note says whether we read the whole paper or only its abstract. We give the main weakness of every study, whichever way it came out. A paper is not left out for finding nothing, and a retracted paper stays with a clear label.</p>
      <h2>Who did the work</h2>
      <p>These pages were drafted with the help of AI and checked by software against the sources named above. No doctor has reviewed them yet. Dr Sheetal Jain is the intended editor, and a page will carry a review date only after the review has happened. Dr Jain practises homeopathy, which you should know when you judge what is here.</p>
      <h2>What we will not publish</h2>
      <ul><li>Doses or advice for patients</li><li>A claim that a remedy cures or treats a condition</li><li>Paid placement, or a link to buy a remedy</li><li>A patient’s story as evidence</li></ul>
      <p>See a mistake? <Link className="link" href="/corrections">Tell us</Link>.</p>
    </Prose>
  </>;
}

const FIXES: [string, string, string][] = [["acon", "Aconitum, Stomach", "added the missing word “thirst” after “heat”"], ["apis", "Apis, Overview", "“perenchymatous” is now “parenchymatous”"], ["ars", "Arsenicum", "“relieves by cold” is now “relieved by cold”"], ["chin", "China", "“dread or open air” is now “dread of open air”"], ["kali-c", "Kali carbonicum, Relationship", "“pricricum” is now “picricum”"], ["lach", "Lachesis", "“every time be sneezes” is now “every time he sneezes”"], ["lyc", "Lycopodium", "“from of nutmeg liver” is now “form of nutmeg liver”"], ["merc", "Mercurius", "“postular” is now “pustular”"], ["nux-v", "Nux vomica", "“pressure s of a stone” is now “pressure as of a stone”"], ["phos", "Phosphorus", "“about e eyes” is now “about eyes”"], ["phos", "Phosphorus", "“col water” is now “cold water”"], ["sulph", "Sulphur", "“2 an 5 am” is now “2 and 5 am”"], ["calc", "Calcarea carbonica, Fever", "“Chillat2 pm” is now “Chill at 2 pm”"], ["nux-v", "Nux vomica", "“situp” is now “sit up”"]];
export function Corrections() {
  return <>
    <Title lead="If something here is wrong, we want to know. We will check it against the source, fix it and list the change on this page.">Found a mistake?</Title>
    <Prose>
      <p>Write to <a className="link" href={`mailto:${BRAND.contact}?subject=Correction`}>{BRAND.contact}</a>. Tell us the page, what it says, and what the book or paper says. A page number or a photo of the page helps a lot. Please do not send anyone’s health details.</p>
      <h2>Corrected so far</h2>
      <p>These 14 slips were in the digital text of Boericke that we started from. We fixed them on 25 December 2026, against the 1922 edition or where the right word was plain.</p>
      <ul>{FIXES.map(([id, where, what]) => <li key={what}><Link className="link" href={`/remedies/${id}`}>{where}</Link>: {what}</li>)}</ul>
      <h2>What we already know is missing</h2>
      <ul><li>Pages 192, 193, 196 and 197 are missing from the scan. The end of Cantharis and the first half of Carbo vegetabilis are therefore unchecked, and marked as such.</li><li>About a third of Kent’s rubrics are not in the repertory yet.</li><li>The grades in the repertory have not been compared with a printed later edition.</li></ul>
    </Prose>
  </>;
}

export function Editor() {
  return <>
    <Title lead="Intended editor of this reference. No page has been reviewed yet.">Dr Sheetal Jain</Title>
    <Prose>
      <p>BHMS (NHMC, Delhi), MD (NHMC, Lucknow), as stated on <Ext href={BRAND.parentUrl}>the clinic’s website</Ext>. Dr Jain practises homeopathy in Delhi.</p>
      <h2>Awaiting review</h2>
      <p>Dr Jain has not written, checked or approved the remedy pages, the repertory, the paper notes or the newsletter. When that changes, each reviewed page will show the date.</p>
      <h2>An interest you should know about</h2>
      <p>{BRAND.name} belongs to the website of a homeopathic clinic. That is a reason to check our work, so we link every source and publish <Link className="link" href="/evidence">what the evidence says</Link>.</p>
      <p>These pages are for reading and study. For anything about the reference, use the <Link className="link" href="/corrections">corrections page</Link>.</p>
    </Prose>
  </>;
}
