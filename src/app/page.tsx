import { siteConfig } from "@/config/site";

export default function Home() {
  return <main className="p-8 text-fg">{siteConfig.name}</main>;
}
