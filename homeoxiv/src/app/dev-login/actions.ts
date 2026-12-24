"use server";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { devAuth } from "@/auth/config";
import { localPath } from "@/lib/format";

export async function devSignIn(form: FormData) {
  if (!devAuth) redirect("/");
  const name = String(form.get("name") ?? "").replace(/[^a-z]/gi, "").slice(0, 20);
  if (name) (await cookies()).set("dev_user", name, { httpOnly: true, sameSite: "lax" });
  else (await cookies()).delete("dev_user");
  redirect(localPath(String(form.get("to") ?? "/")));
}
