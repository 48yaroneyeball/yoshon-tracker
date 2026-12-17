import { LargeTitle } from "@/components/LargeTitle";
import { NewsFeed } from "@/components/NewsFeed";

export default function NewsPage() {
  return (
    <LargeTitle title="Alerts" subtitle="New yoshon headlines, newest first.">
      <NewsFeed />
    </LargeTitle>
  );
}
