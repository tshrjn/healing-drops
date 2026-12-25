import type { Metadata } from "next";
import { accountsOpen } from "@/auth/config";
import Link from "@/components/link";
import { PageHead } from "@/components/page-head";
import { BRAND } from "@/lib/brand";
import { catalog } from "@/lib/catalog";
import { day, plural } from "@/lib/format";
import { EDIT_MINUTES } from "@/lib/social";
import { CAVEATS, STUDY_TYPES, type Caveat } from "@/lib/taxonomy";
import { TRENDING } from "@/lib/catalog/types";

export const metadata: Metadata = { title: "How this site works", description: `Where the papers on ${BRAND.name} come from, how summaries are written, and what the numbers mean.`, alternates: { canonical: "/about" } };

const Part = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => <section aria-labelledby={id} className="border-t border-rule py-6"><h2 id={id} className="font-display text-2xl font-semibold">{title}</h2><div className="mt-2 space-y-3 font-read text-lg leading-relaxed">{children}</div></section>;

export default async function About() {
  const stats = await catalog.stats();
  return <div className="max-w-[68ch]">
    <PageHead title="How this site works"><p>{BRAND.name} collects published research on homeopathy so that it can be found, read and discussed in one place. It is part of {BRAND.parent}, the website of Dr Sheetal Jain, a homeopathic doctor. You should know that when you judge what is here.</p></PageHead>
    <Part id="papers" title="Which papers are here">
      <p>The catalogue holds {plural(stats.about + stats.mentions, "paper")}{stats.newest && <>, the newest from {day(stats.newest)}</>}. They come from Europe PMC and PubMed, two public indexes of medical research. A paper is included when its title, abstract or subject headings mention homeopathy.</p>
      {stats.sources && <p><strong className="font-semibold">Sources last checked {day(stats.sources.checked)}.</strong> A correction or a retraction since then is not here yet.{stats.sources.missed > 0 && <> That day {plural(stats.sources.missed, "paper")} here could not be looked up, so {stats.sources.missed === 1 ? "it stands" : "they stand"} as {stats.sources.missed === 1 ? "it was" : "they were"} at an earlier check.</>}</p>}
      <p>{plural(stats.about, "paper")} {stats.about === 1 ? "is" : "are"} about homeopathy, going by the title, journal, keywords and subject headings. The rest only mention it in the abstract. Search and the New and Most cited lists leave those out unless you choose to include them, and so do the topics you follow. The pages of authors and institutions show them with a label, and a search for a paper&rsquo;s own DOI or number always finds it.</p>
      <p>What a paper concludes plays no part in whether it is included, whether it counts as being about homeopathy, or how high it is listed. Trials that found no effect, critical papers and retracted papers are kept. A retracted paper carries a label wherever it appears, including in copied citations. It has no summary, figure or PDF here, takes no new stars, and is left out of Trending, Most starred, Most discussed, Most cited and Related papers. When we know that another report of the same trial was retracted, the paper&rsquo;s page says so.</p>
      <p>Much homeopathy research is published in journals these indexes do not cover, so this is not a complete record.</p>
    </Part>
    <Part id="study-types" title="What the study types mean">
      <p>The label on each paper comes from the source record or, failing that, from the wording of the title and abstract. It says how the study was done. It is not a grade.</p>
      <dl className="font-sans text-base">{Object.entries(STUDY_TYPES).map(([k, t]) => <div key={k} className="border-t border-rule py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4"><dt className="font-semibold">{t.label}</dt><dd className="text-soft">{t.note}</dd></div>)}</dl>
    </Part>
    <Part id="summaries" title="How summaries are written">
      <p>Summaries are written by Claude, an AI model made by Anthropic, from the abstract, or from the full paper where its licence allows. Each one says which it used. They are written once, in advance, and dropped if the abstract changes or the paper is retracted.</p>
      <p>The model is told to report only what the paper says, including the study type, the sample size, the limits and results that showed no difference. A second, stronger AI model then compares each statement with the same text and has to quote the passage behind it. The site makes sure that the passage is really there. If the second model finds something wrong, the summary is written again once, and left out if it still fails.</p>
      <p>Summaries that have been through this say “checked by a second AI model” at the end.{stats.unchecked > 0 && " Some older ones, written from an abstract, have not been yet."} Both models can still make mistakes, and nobody has checked every summary by hand, so read the abstract beside it, and the paper itself, before relying on one.</p>
      <p>“Outcome reported by the authors” is the authors&rsquo; own conclusion as the model read it. It does not say whether the treatment works, and it is not our view. Only randomised trials and systematic reviews with a comparison group have this label, and only when the second model has checked the summary and did not question the label. A paper has none if it was retracted, or if another report of the same trial was.</p>
      <p>Where the second model found no error but still had a doubt, the summary says how many points are open and shows them. It then does not count as a clean check.</p>
      <p>A randomised trial that was not double-blind against placebo says so beside its result, whatever the result was.</p>
      <dl className="font-sans text-base">{(Object.keys(CAVEATS) as Caveat[]).map((k) => <div key={k} className="border-t border-rule py-2 sm:grid sm:grid-cols-[11rem_1fr] sm:gap-4"><dt className="font-semibold">{CAVEATS[k].label}</dt><dd className="text-soft">{CAVEATS[k].note}.</dd></div>)}</dl>
      <p>“No comparison group” means that nobody was treated differently, so a change cannot be put down to the treatment. A few randomised studies carry it too, when everyone in them had the same treatment. A treatment study like that is called “Uncontrolled study”, and not a trial. Surveys, interviews and papers on a method do not carry it, because they try no treatment.</p>
      <p>“Remedy company” means that the record of the paper names a company that makes or sells homeopathic or anthroposophic medicines, a company of the same group, or a pharmacy, shop or clinic that sells them: as a funder, as the source of the medicine or of the samples, as an author&rsquo;s address, or in what an author declares. The paper&rsquo;s page says which. It is shown whatever the paper found, and a record that names nobody does not prove that nobody was involved.</p>
      <p>“n =” is the number of people who were randomised or, where nobody was, the number who were analysed. People who were only invited, screened or left out are not in it.</p>
    </Part>
    <Part id="numbers" title="What the numbers mean">
      <p>Stars and comments count what readers of this site do. Trending uses only the stars and comments of the last {TRENDING.windowDays} days. None of these measures the quality of a study or the strength of its evidence.</p>
      <p>Citation counts come from Europe PMC. A paper can be cited because others disagree with it.</p>
    </Part>
    <Part id="people" title="Authors and institutions">
      <p>Names and addresses are taken from the papers. An author page without an ORCID identifier groups papers by name, so it may mix two people or split one, and the page says so. Having a page here does not mean that a person or institution has joined, or that they endorse this site.</p>
    </Part>
    <Part id="comments" title="Comments and accounts">
      {!accountsOpen && <p>Accounts are not open yet, so starring, following and commenting are unavailable for now.</p>}
      <p>Comments are readers&rsquo; own views. They are not reviewed before they appear. Readers choose their own names, so the one after the @ is what tells two of them apart. A reader with the name of an author here is marked as not verified, which does not mean that they are someone else. A passage quoted from the summary, abstract or figure is checked against this page. One quoted from a PDF is not, and it is labelled that way. You can edit your own for {EDIT_MINUTES} minutes and delete it at any time. Any signed-in reader can report a comment, and a moderator can hide it or suspend the account behind it. A reported comment cannot be edited until a moderator has looked at it. If its writer deletes it, moderators keep the reported text until then.</p>
      <p>Your name and comments are public. Your email address, stars, follows, highlights and notes are not. You can delete everything from your profile page. If your account is suspended when you do, we keep a scrambled code made from your email address and the date of the suspension, and nothing else, so that signing up again does not lift the suspension. We keep the code until that address signs up again. It is deleted then, and the new account starts out suspended. To ask for a suspension to be lifted, write to <a className="link" href={`mailto:${BRAND.contact}`}>{BRAND.contact}</a>. To stop people guessing passwords or overloading the site, we count tries to sign in, searches and downloaded lists for up to a day. The count is kept under a scrambled code, not under your email or network address, and does not say what you searched for. Your last six searches are kept in your own browser, not here, and the search box has a button that clears them. Please do not post health details about yourself or anyone else.</p>
    </Part>
    <Part id="advice" title="Not medical advice">
      <p>Nothing here tells you what to take, or whether to stop a treatment. Talk to a qualified doctor about your own care.</p>
    </Part>
    <Part id="corrections" title="Corrections">
      <p>If a record or summary is wrong, or you are an author and something about your work should change, write to <a className="link" href={`mailto:${BRAND.contact}`}>{BRAND.contact}</a>. You can also <Link className="link" href="/search">search for the paper</Link> and leave a comment.</p>
    </Part>
  </div>;
}
