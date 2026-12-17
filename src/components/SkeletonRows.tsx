export function SkeletonRows({ count = 3, label = "Loading" }: { count?: number; label?: string }) {
  return (
    <div className="group" role="status" aria-label={label}>
      {Array.from({ length: count }, (_, index) => (
        <div className="skel-row" key={index}>
          <span className="skel circle" />
          <span className="skel-copy">
            <span className="skel" />
            <span className="skel short" />
          </span>
        </div>
      ))}
    </div>
  );
}
