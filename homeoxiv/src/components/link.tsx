import NextLink from "next/link";

/** Every page is rendered on request, so fetching each link in view ahead of time would cost dozens of server calls per visit. */
export default function Link(props: React.ComponentProps<typeof NextLink>) {
  return <NextLink prefetch={false} {...props} />;
}
