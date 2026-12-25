/**
 * For a browser that runs no scripts. A page arrives as its loading shapes in `main`, and further down the real content in a hidden
 * block, which a script of React moves into place. The two are paired by number: `<template id="B:1">` stands before the shapes and
 * `<div hidden id="S:1">` holds the content. These rules hide the shapes and show the content where they were, above the footer.
 * Tailwind keeps everything `hidden` out of sight with an important rule in its base layer. Among important rules the earlier layer wins,
 * so the one against it stands in the theme layer.
 * The number depends on how many other parts of the page had to wait, so the first few are covered. A test asks React for a page like that.
 */
export const NO_SCRIPT = [0, 1, 2, 3].map((n) => {
  const waiting = `body:has(>main>template[id="B:${n}"])`;
  return `${waiting}>main{flex:none;padding:0}${waiting}>main>*{display:none}${waiting}>footer{order:1}${waiting}>div[id="S:${n}"]{flex:1;width:100%;max-width:80rem;margin-inline:auto;padding:0 1rem 4rem}@media(min-width:40rem){${waiting}>div[id="S:${n}"]{padding-inline:1.5rem}}@layer theme{${waiting}>div[id="S:${n}"]{display:block!important}}`;
}).join("");
