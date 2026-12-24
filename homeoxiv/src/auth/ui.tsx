import { ClerkProvider, SignIn, SignOutButton, SignUp, UserButton } from "@clerk/nextjs";
import Link from "next/link";
import { initials } from "@/lib/format";
import { clerkEnabled } from "./config";

export function AuthProvider({ children }: { children: React.ReactNode }) {
  return clerkEnabled ? <ClerkProvider signInUrl="/sign-in" signUpUrl="/sign-up" appearance={{ variables: { colorPrimary: "#13773a", fontFamily: "inherit" } }}>{children}</ClerkProvider> : children;
}
/** Both forms return the reader to `redirect_url`, which the provider reads from the address. */
export const SignInForm = () => <SignIn />;
export const SignUpForm = () => <SignUp />;

export const AccountButton = ({ name }: { name: string }) => clerkEnabled
  ? <span className="mx-1.5 flex size-8 items-center"><UserButton /></span>
  : <Link href="/dev-login" aria-label={`Signed in as ${name}`} className="mx-1 grid size-8 place-items-center rounded-full bg-green text-xs font-bold text-on-green">{initials(name)}</Link>;
export const SignOut = () => clerkEnabled ? <SignOutButton><button type="button" className="btn">Sign out</button></SignOutButton> : <Link className="btn" href="/dev-login">Sign out</Link>;
