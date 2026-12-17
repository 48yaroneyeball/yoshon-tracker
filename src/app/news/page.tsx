import { NewsFeed } from "@/components/NewsFeed";

export default function NewsPage() {
  return (
    <div className="space-y-3">
      <h1 className="serif text-4xl">Alerts</h1>
      <p>New yoshon headlines, newest first.</p>
      <NewsFeed />
    </div>
  );
}
