/** Puts text on the clipboard. Text that still has to be fetched is handed over as a promise, because Safari allows copying only at the moment of the press. */
export async function copyText(text: string | (() => Promise<string>)): Promise<boolean> {
  try {
    if (typeof text === "string") await navigator.clipboard.writeText(text);
    else if (typeof ClipboardItem === "undefined") await navigator.clipboard.writeText(await text());
    else await navigator.clipboard.write([new ClipboardItem({ "text/plain": text().then((t) => new Blob([t], { type: "text/plain" })) })]);
    return true;
  } catch { return false; }
}
